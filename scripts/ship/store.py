#!/usr/bin/env python3
"""Keeps the App Store page, prices and submission in step with this repo.

    store.py check          read only: what App Store Connect has right now
    store.py overview       read only: all games at once, which version waits and what Apple said
    store.py register       the bundle ID with Game Center switched on; prints the team
    store.py leaderboards   the two Game Center rankings: best score, and today's run
    store.py products       names, prices, free trial and review pictures of everything you sell
    store.py listing        version number, age rating, name, description, keywords and pictures in every language
    store.py setup          once per game: category, content rights, price and countries
    store.py contact        the review contact from Orbit's page, for every game
    store.py attach         build and review notes
    store.py testflight     the game on Roni's own iPhone: a private test group with only the account holder in it
    store.py submit         send the version, and every new or changed product, to App Review
    store.py unlock         take back a submission that is stuck, so its parts can be edited
    store.py withdraw       take back a version that still waits for review, to put a newer build in; it queues again
    store.py event          the App Store event in store/event.json, as a draft
    store.py event_submit   send that event to App Review, once the version that has it is out
    store.py nominate       the suggestion to Apple's editors in nomination.json, as a draft; once sent, only what can still change
    store.py nominate-send  send that draft, if it is what the file says. UPLOAD=dry: only these two just say what they would do
    store.py creative       upload the page header and search picture (store/creative) and send them to review
    store.py place          put those pictures on the live page, once approved

Every step can be run again: it only changes what is different. GAME says which game. Its words and prices
live in store/<game>/listing.json and products.json, its pictures in store/<game>/screenshots/<locale>/.
Needs ASC_KEY_ID, ASC_ISSUER_ID and ASC_KEY_P8 in the environment. Never prints them.
"""
import datetime
import hashlib
import json
import os
import pathlib
import re
import sys
import time

import jwt
import requests

ROOT = pathlib.Path(__file__).resolve().parents[2]
GAME = os.environ.get("GAME", "")
STORE = ROOT / "store" / GAME
DRY = os.environ.get("UPLOAD") == "dry"  # only nominate and nominate-send ask
API = "https://api.appstoreconnect.apple.com"
EDITABLE = {"PREPARE_FOR_SUBMISSION", "DEVELOPER_REJECTED", "REJECTED", "METADATA_REJECTED", "INVALID_BINARY", "READY_FOR_REVIEW"}
DRAFT = EDITABLE | {"READY_TO_SUBMIT", "MISSING_METADATA", None}  # the same for things you sell
LIMITS = {
    "listing.json": {"name": 30, "subtitle": 30, "keywords": 100, "promotionalText": 170},
    "products.json": {"name": 30, "description": 45},
    "event.json": {"name": 30, "shortDescription": 50, "longDescription": 120},
    "nomination.json": {"name": 60, "description": 1000, "notes": 500},
}


# --- talking to Apple ---------------------------------------------------------

def token(cache={}, fresh=False):
    if fresh or cache.get("exp", 0) - time.time() < 120:
        now = int(time.time())
        cache["exp"] = now + 1000
        cache["jwt"] = jwt.encode(
            {"iss": os.environ["ASC_ISSUER_ID"].strip(), "iat": now, "exp": cache["exp"], "aud": "appstoreconnect-v1"},
            os.environ["ASC_KEY_P8"].strip() + "\n",
            algorithm="ES256",
            headers={"kid": os.environ["ASC_KEY_ID"].strip(), "typ": "JWT"},
        )
    return cache["jwt"]


def call(method, path, body=None, ok_missing=False, once=False, **params):
    """once: no second try after a 500, because Apple may have done it all the same, and then there would be two."""
    url, refused = path if path.startswith("http") else API + path, 0
    for attempt in range(6):
        r = requests.request(method, url, json=body, params=params or None, timeout=90,
                             headers={"Authorization": f"Bearer {token(fresh=refused > 0)}"})
        if r.status_code == 401 and refused < 2:  # now and then Apple turns down credentials that worked a second ago
            refused += 1
            time.sleep(5 * refused)
            continue
        if r.status_code == 429 or r.status_code in (500, 502, 503, 504) and not once:
            time.sleep(5 * (attempt + 1))
            continue
        break
    if r.status_code == 404 and ok_missing:
        return None
    if r.status_code >= 400:
        try:
            why = "; ".join(f"{e.get('code')}: {e.get('title')} {e.get('detail') or ''} {e.get('meta') or ''} {e.get('source') or ''}" for e in r.json()["errors"])
        except Exception:
            why = r.text[:400]
        raise SystemExit(f"Apple refused {method} {path.split('?')[0]} ({r.status_code}): {why}")
    return r.json() if r.content else None


def every(path, **params):
    """All pages of a list."""
    page, out = call("GET", path, limit=200, **params), []
    while page:
        out += page["data"]
        following = page.get("links", {}).get("next")
        page = call("GET", following) if following else None
    return out


def ref(kind, id):
    return {"data": {"type": kind, "id": id}}


def create(kind, attributes=None, api=1, included=None, **relationships):
    body = {"data": {"type": kind, "relationships": relationships}}
    if attributes is not None:
        body["data"]["attributes"] = attributes
    if included:
        body["included"] = included
    return call("POST", f"/v{api}/{kind}", body)["data"]


def update(item, api=1, **wanted):
    """Send only the attributes that really differ."""
    have = item.get("attributes", {})
    changed = {k: v for k, v in wanted.items()
               if (have.get(k) != v if isinstance(v, bool) else (have.get(k) or "") != (v or ""))}
    if changed:
        call("PATCH", f"/v{api}/{item['type']}/{item['id']}",
             {"data": {"type": item["type"], "id": item["id"], "attributes": changed}})
        print(f"  {item['type']}: {', '.join(changed)}")
    return bool(changed)


def upload(kind, path, api=1, extra=None, **relationships):
    """Reserve, send and confirm one file, then wait until Apple has processed it."""
    data = path.read_bytes()
    item = create(kind, {"fileName": path.name, "fileSize": len(data), **(extra or {})}, api, **relationships)
    for part in item["attributes"]["uploadOperations"]:
        chunk = data[part["offset"]:part["offset"] + part["length"]]
        requests.request(part["method"], part["url"], data=chunk, timeout=180,
                         headers={h["name"]: h["value"] for h in part["requestHeaders"]}).raise_for_status()
    call("PATCH", f"/v{api}/{kind}/{item['id']}", {"data": {
        "type": kind, "id": item["id"],
        "attributes": {"uploaded": True, **({} if extra else {"sourceFileChecksum": hashlib.md5(data).hexdigest()})},
    }})
    for _ in range(40):
        state = call("GET", f"/v{api}/{kind}/{item['id']}")["data"]["attributes"].get("assetDeliveryState") or {}
        if state.get("state") == "COMPLETE":
            return item["id"]
        if state.get("state") == "FAILED":
            raise SystemExit(f"Apple could not use {path.name}: {state.get('errors')}")
        time.sleep(4)
    raise SystemExit(f"Apple is still processing {path.name}")


# --- finding things -----------------------------------------------------------

def plan_of(name):
    """One of the files in store/. Stops before anything goes out if a text is too long for Apple or still has a [blank]."""
    plan, wrong = json.loads((STORE / name).read_text(encoding="utf-8")), []

    def read(where, value):
        if isinstance(value, dict):
            for key, inner in value.items():
                read([*where, key], inner)
        elif isinstance(value, list):
            for inner in value:
                read(where, inner)
        elif isinstance(value, str):
            most = LIMITS[name].get(where[-1], 4000) if name == "nomination.json" or {"locales", "texts", "pages"} & set(where) else 4000
            if len(value) > most:
                wrong.append(f"{' > '.join(where)}: {len(value)} characters, Apple takes {most}")
            if re.search(r"\[.+?\]", value):
                wrong.append(f"{' > '.join(where)}: still has a [blank]")

    read([], plan)
    if wrong:
        raise SystemExit(f"store/{name} isn't ready:\n  " + "\n  ".join(wrong))
    return plan


def the_app():
    bundle = plan_of("listing.json")["bundleId"]
    found = call("GET", "/v1/apps", **{"filter[bundleId]": bundle})["data"]
    if not found:
        raise SystemExit(f"App Store Connect has no app with the bundle ID {bundle}")
    return found[0]


def draft_version(app, new=None):
    versions = every(f"/v1/apps/{app['id']}/appStoreVersions", **{"filter[platform]": "IOS"})
    for v in versions:
        if v["attributes"]["appStoreState"] in EDITABLE:
            return v
    if new:
        print("  new version", new)
        return create("appStoreVersions", {"platform": "IOS", "versionString": new}, app=ref("apps", app["id"]))
    raise SystemExit("There is no draft version: " + str([v["attributes"]["appStoreState"] for v in versions]))


def newest_version(app):
    return every(f"/v1/apps/{app['id']}/appStoreVersions", **{"filter[platform]": "IOS"})[0]


def draft_info(app):
    infos = every(f"/v1/apps/{app['id']}/appInfos")
    for i in infos:
        if i["attributes"].get("state") in EDITABLE or i["attributes"].get("appStoreState") in EDITABLE:
            return i
    raise SystemExit("There is no editable app information")


def find_draft(owner_path):
    return next((v for v in every(f"{owner_path}/versions") if v["attributes"].get("state") in DRAFT), None)


def states(owner_path):
    return [(v["attributes"].get("version"), v["attributes"].get("state"),
             [(l["attributes"]["locale"], l["attributes"]["name"]) for l in every(f"/v1/{v['type']}/{v['id']}/localizations")])
            for v in every(f"{owner_path}/versions")]


def localize(item, path, texts):
    """Names and descriptions of something you sell live on its versions. A new draft is made only when a text is different."""
    one = item["type"][:-1]  # subscriptionGroup, subscription or inAppPurchase

    def read(version):
        return {l["attributes"]["locale"]: l for l in every(f"/v1/{version['type']}/{version['id']}/localizations")}

    draft = find_draft(path)
    if not draft:
        newest = max(every(f"{path}/versions"), key=lambda v: v["attributes"]["version"], default=None)
        live = read(newest) if newest else {}
        if all(locale in live and live[locale]["attributes"].get(k) == t for locale, text in texts.items() for k, t in text.items()):
            return
        draft = create(f"{one}Versions", **{one: ref(item["type"], item["id"])})
    have = read(draft)
    for locale, text in texts.items():
        if locale in have:
            update(have[locale], 2, **text)
        else:
            create(f"{one}Localizations", {"locale": locale, **text}, 2, version=ref(draft["type"], draft["id"]))
            print(f"  {one}: added {locale}")


# --- steps ---------------------------------------------------------------------

def check():
    app = the_app()
    a = app["attributes"]
    print("app", app["id"], a["name"], "| purchase notices:", a.get("subscriptionStatusUrl"), a.get("subscriptionStatusUrlVersion"))
    for v in every(f"/v1/apps/{app['id']}/appStoreVersions", **{"filter[platform]": "IOS"})[:4]:
        print("version", v["attributes"]["versionString"], v["attributes"]["appStoreState"], v["attributes"].get("releaseType"))
    for i in every(f"/v1/apps/{app['id']}/appInfos"):
        locales = [l["attributes"]["locale"] for l in every(f"/v1/appInfos/{i['id']}/appInfoLocalizations")]
        print("info", i["attributes"].get("state"), locales)
    v = newest_version(app)
    for l in every(f"/v1/appStoreVersions/{v['id']}/appStoreVersionLocalizations"):
        sets = every(f"/v1/appStoreVersionLocalizations/{l['id']}/appScreenshotSets")
        shots = {s["attributes"]["screenshotDisplayType"]: len(every(f"/v1/appScreenshotSets/{s['id']}/appScreenshots")) for s in sets}
        print("page", l["attributes"]["locale"], shots)
    info = every(f"/v1/apps/{app['id']}/appInfos")[-1]
    rating = call("GET", f"/v1/appInfos/{info['id']}/ageRatingDeclaration")["data"]
    print("age rating", {k: x for k, x in rating["attributes"].items() if x not in (None, "NONE", False)},
          "| unanswered:", [k for k, x in rating["attributes"].items() if x is None])
    for g in every(f"/v1/apps/{app['id']}/subscriptionGroups"):
        print("group", g["id"], g["attributes"]["referenceName"], states(f"/v1/subscriptionGroups/{g['id']}"))
        for s in every(f"/v1/subscriptionGroups/{g['id']}/subscriptions"):
            price = call("GET", f"/v1/subscriptions/{s['id']}/prices", include="subscriptionPricePoint", **{"filter[territory]": "USA"})
            usd = [x["attributes"]["customerPrice"] for x in price.get("included", [])]
            offers = every(f"/v1/subscriptions/{s['id']}/introductoryOffers")
            print("  subscription", s["attributes"]["productId"], s["attributes"]["state"], states(f"/v1/subscriptions/{s['id']}"), "USD", usd,
                  "trials", len(offers), {(o["attributes"]["offerMode"], o["attributes"]["duration"]) for o in offers})
    for p in every(f"/v1/apps/{app['id']}/inAppPurchasesV2"):
        print("purchase", p["attributes"]["productId"], p["attributes"]["state"], states(f"/v2/inAppPurchases/{p['id']}"))
    for b in call("GET", "/v1/builds", limit=5, sort="-uploadedDate", include="preReleaseVersion", **{"filter[app]": app["id"]})["data"]:
        print("build", b["attributes"]["version"], b["attributes"]["processingState"], b["attributes"]["uploadedDate"])
    for s in every("/v1/reviewSubmissions", **{"filter[app]": app["id"]})[:5]:
        items = every(f"/v1/reviewSubmissions/{s['id']}/items", include="appStoreVersion,subscriptionVersion,subscriptionGroupVersion,inAppPurchaseVersion,appEvent,appAssetLibraryImage")
        print("submission", s["id"], s["attributes"]["state"], s["attributes"].get("submittedDate"), [
            (i["attributes"]["state"], [k for k, r in i["relationships"].items() if r.get("data")]) for i in items])


def overview():
    """All games at once: the newest two versions, and what became of the last thing sent to App Review."""
    for path in sorted((ROOT / "store").glob("*/listing.json")):
        game, bundle = path.parent.name, json.loads(path.read_text(encoding="utf-8"))["bundleId"]
        app = call("GET", "/v1/apps", **{"filter[bundleId]": bundle})["data"][0]
        for v in every(f"/v1/apps/{app['id']}/appStoreVersions", **{"filter[platform]": "IOS"})[:2]:
            print("version", v["attributes"]["versionString"], v["attributes"]["appStoreState"], "of", game)
        for s in every("/v1/reviewSubmissions", **{"filter[app]": app["id"]})[:1]:
            print("submission", s["attributes"]["state"], s["attributes"].get("submittedDate"), "of", game)


def price_points(path, usd, regional, **plan):
    """Apple's matching price in every country, and a lower one where `regional` says so."""
    base = [p for p in every(f"{path}/pricePoints", **{"filter[territory]": "USA", **plan})
            if float(p["attributes"]["customerPrice"]) == usd]
    if not base:
        raise SystemExit(f"Apple has no {usd} USD price")
    kind = base[0]["type"]
    points = {"USA": (base[0]["id"], usd)}
    page = call("GET", f"/v1/{kind}/{base[0]['id']}/equalizations", limit=200, include="territory", **plan)
    while page:
        for p in page["data"]:
            points[p["relationships"]["territory"]["data"]["id"]] = (p["id"], float(p["attributes"]["customerPrice"]))
        following = page.get("links", {}).get("next")
        page = call("GET", following) if following else None
    for country, share in regional.items():
        if country not in points:
            continue
        target = points[country][1] * share
        options = every(f"{path}/pricePoints", **{"filter[territory]": country, **plan})
        best = min(options, key=lambda p: abs(float(p["attributes"]["customerPrice"]) - target))
        points[country] = (best["id"], float(best["attributes"]["customerPrice"]))
    return points


def review_picture(product, kind, owner_name):
    picture = STORE / "review-paywall.png"
    have = call("GET", f"/{'v2' if product['type'] == 'inAppPurchases' else 'v1'}/{product['type']}/{product['id']}/appStoreReviewScreenshot", ok_missing=True)
    if have and have.get("data"):
        if (have["data"]["attributes"].get("fileSize") or 0) == picture.stat().st_size:
            return
        call("DELETE", f"/v1/{kind}/{have['data']['id']}")
    upload(kind, picture, **{owner_name: ref(product["type"], product["id"])})
    print("  review picture sent")


def products():
    plan, app = plan_of("products.json"), the_app()
    if plan.get("notices"):  # where Apple tells your server about every purchase
        update(app, subscriptionStatusUrl=plan["notices"], subscriptionStatusUrlVersion="V2",
               subscriptionStatusUrlForSandbox=plan["notices"], subscriptionStatusUrlVersionForSandbox="V2")
    territories = [t["id"] for t in every("/v1/territories")]
    everywhere = {"data": [{"type": "territories", "id": t} for t in territories]}

    if plan["subscriptions"]:
        groups = every(f"/v1/apps/{app['id']}/subscriptionGroups")
        group = groups[0] if groups else create("subscriptionGroups", {"referenceName": next(iter(plan["group"].values()))}, app=ref("apps", app["id"]))
        localize(group, f"/v1/subscriptionGroups/{group['id']}", {l: {"name": n} for l, n in plan["group"].items()})
        have = {s["attributes"]["productId"]: s for s in every(f"/v1/subscriptionGroups/{group['id']}/subscriptions")}
    for item in plan["subscriptions"]:
        print(item["productId"])
        sub = have.get(item["productId"])
        if not sub:
            sub = create("subscriptions", {"name": item["name"], "productId": item["productId"], "subscriptionPeriod": item["period"],
                                           "familySharable": False, "groupLevel": 1, "reviewNote": item["reviewNote"]},
                         group=ref("subscriptionGroups", group["id"]))
            print("  created")
        update(sub, reviewNote=item["reviewNote"])
        path = f"/v1/subscriptions/{sub['id']}"
        localize(sub, path, item["texts"])
        if not call("GET", f"{path}/subscriptionAvailability", ok_missing=True):
            create("subscriptionAvailabilities", {"availableInNewTerritories": True},
                   subscription=ref("subscriptions", sub["id"]), availableTerritories=everywhere)
        page, current = call("GET", f"{path}/prices", limit=200, include="subscriptionPricePoint,territory"), {}
        while page:
            for p in page["data"]:
                current[p["relationships"]["territory"]["data"]["id"]] = p["relationships"]["subscriptionPricePoint"]["data"]["id"]
            following = page.get("links", {}).get("next")
            page = call("GET", following) if following else None
        changed = 0
        for country, (point, _) in price_points(path, item["usd"], plan["regional"], **{"filter[planType]": "UPFRONT"}).items():
            if current.get(country) == point:
                continue
            create("subscriptionPrices", {"startDate": None, "preserveCurrentPrice": False}, subscription=ref("subscriptions", sub["id"]),
                   subscriptionPricePoint=ref("subscriptionPricePoints", point), territory=ref("territories", country))
            changed += 1
        print(f"  prices set in {changed} countries")
        if item.get("trial") and not every(f"{path}/introductoryOffers"):
            for t in territories:
                create("subscriptionIntroductoryOffers", {"duration": item["trial"], "offerMode": "FREE_TRIAL", "numberOfPeriods": 1},
                       subscription=ref("subscriptions", sub["id"]), territory=ref("territories", t))
            print("  free trial added")
        review_picture(sub, "subscriptionAppStoreReviewScreenshots", "subscription")

    have = {p["attributes"]["productId"]: p for p in every(f"/v1/apps/{app['id']}/inAppPurchasesV2")}
    for item in plan["purchases"]:
        print(item["productId"])
        iap = have.get(item["productId"])
        if not iap:
            iap = create("inAppPurchases", {"name": item["name"], "productId": item["productId"], "inAppPurchaseType": "NON_CONSUMABLE",
                                            "familySharable": False, "reviewNote": item["reviewNote"]}, 2, app=ref("apps", app["id"]))
            print("  created")
        path = f"/v2/inAppPurchases/{iap['id']}"
        localize(iap, path, item["texts"])
        if not call("GET", f"{path}/inAppPurchaseAvailability", ok_missing=True):
            create("inAppPurchaseAvailabilities", {"availableInNewTerritories": True},
                   inAppPurchase=ref("inAppPurchases", iap["id"]), availableTerritories=everywhere)
        points = price_points(path, item["usd"], plan["regional"])
        manual = {c: points[c][0] for c in ["USA", *plan["regional"]] if c in points}
        create("inAppPurchasePriceSchedules", None, inAppPurchase=ref("inAppPurchases", iap["id"]), baseTerritory=ref("territories", "USA"),
               manualPrices={"data": [{"type": "inAppPurchasePrices", "id": "${%s}" % c} for c in manual]},
               included=[{"type": "inAppPurchasePrices", "id": "${%s}" % c, "attributes": {"startDate": None}, "relationships": {
                   "inAppPurchaseV2": ref("inAppPurchases", iap["id"]),
                   "inAppPurchasePricePoint": ref("inAppPurchasePricePoints", p)}} for c, p in manual.items()])
        print(f"  prices set, {len(manual)} by hand, the rest by Apple")
        review_picture(iap, "inAppPurchaseAppStoreReviewScreenshots", "inAppPurchaseV2")


def register():
    """Xcode can't sign before Apple knows the bundle ID. The app itself has to be made by hand in App Store Connect."""
    pages = plan_of("listing.json")
    found = [b for b in every("/v1/bundleIds", **{"filter[identifier]": pages["bundleId"]}) if b["attributes"]["identifier"] == pages["bundleId"]]
    bundle = found[0] if found else create("bundleIds", {"identifier": pages["bundleId"], "name": pages["locales"]["en-US"]["name"].split(":")[0], "platform": "IOS"})
    print("bundle ID", pages["bundleId"], "was there" if found else "registered")
    if not any(c["attributes"]["capabilityType"] == "GAME_CENTER" for c in call("GET", f"/v1/bundleIds/{bundle['id']}/bundleIdCapabilities")["data"]):
        create("bundleIdCapabilities", {"capabilityType": "GAME_CENTER", "settings": []}, bundleId=ref("bundleIds", bundle["id"]))
        print("  Game Center switched on")
    if os.environ.get("GITHUB_ENV"):
        with open(os.environ["GITHUB_ENV"], "a") as out:
            out.write(f"TEAM={bundle['attributes']['seedId']}\n")


def leaderboards():
    pages, app = plan_of("listing.json"), the_app()
    found = call("GET", f"/v1/apps/{app['id']}/gameCenterDetail", ok_missing=True)
    detail = (found or {}).get("data") or create("gameCenterDetails", {}, app=ref("apps", app["id"]))
    # First, or Apple refuses to release a ranking.
    version = draft_version(app, pages["version"])
    if not (call("GET", f"/v1/appStoreVersions/{version['id']}/gameCenterAppVersion", ok_missing=True) or {}).get("data"):
        create("gameCenterAppVersions", None, appStoreVersion=ref("appStoreVersions", version["id"]))
        print("  Game Center switched on for this version")
    have = {b["attributes"]["vendorIdentifier"]: b for b in every(f"/v1/gameCenterDetails/{detail['id']}/gameCenterLeaderboards")}
    tomorrow = time.strftime("%Y-%m-%dT00:00:00Z", time.gmtime(time.time() + 86400))
    for board, name, more in (("best", "Best score", {}), ("daily", "Today's run", {"recurrenceStartDate": tomorrow, "recurrenceDuration": "PT24H", "recurrenceRule": "FREQ=DAILY;INTERVAL=1"})):
        key = f"{pages['bundleId']}.{board}"
        made = have.get(key)
        if made and every(f"/v1/gameCenterLeaderboards/{made['id']}/releases"):
            continue
        made = made or create("gameCenterLeaderboards", {"defaultFormatter": "INTEGER", "referenceName": name, "vendorIdentifier": key,
                                                 "submissionType": "BEST_SCORE", "scoreSortType": "DESC", **more},
                      gameCenterDetail=ref("gameCenterDetails", detail["id"]))
        if not every(f"/v1/gameCenterLeaderboards/{made['id']}/localizations"):
            create("gameCenterLeaderboardLocalizations", {"locale": "en-US", "name": name}, gameCenterLeaderboard=ref("gameCenterLeaderboards", made["id"]))
        create("gameCenterLeaderboardReleases", None, gameCenterDetail=ref("gameCenterDetails", detail["id"]), gameCenterLeaderboard=ref("gameCenterLeaderboards", made["id"]))
        print("  ranking added:", name)


def listing():
    pages, app = plan_of("listing.json"), the_app()
    version = draft_version(app, pages["version"])
    info = draft_info(app)
    update(version, versionString=pages["version"], copyright=pages["copyright"], releaseType="AFTER_APPROVAL")
    update(call("GET", f"/v1/appInfos/{info['id']}/ageRatingDeclaration")["data"], **pages["ageRating"])
    names = {l["attributes"]["locale"]: l for l in every(f"/v1/appInfos/{info['id']}/appInfoLocalizations")}

    def page_texts():
        return {l["attributes"]["locale"]: l for l in every(f"/v1/appStoreVersions/{version['id']}/appStoreVersionLocalizations")}

    texts = page_texts()
    for locale, page in pages["locales"].items():
        print(locale)
        name = {"name": page["name"], "subtitle": page["subtitle"], "privacyPolicyUrl": pages["privacy"]}
        text = {k: page[k] for k in ("description", "keywords", "promotionalText", "whatsNew") if k in page} | {"supportUrl": pages["support"]}
        if "marketing" in pages:  # AdMob looks for app-ads.txt on this site
            text["marketingUrl"] = pages["marketing"]
        if locale in names:
            update(names[locale], **name)
        else:
            create("appInfoLocalizations", {"locale": locale, **name}, appInfo=ref("appInfos", info["id"]))
            texts = page_texts()  # Apple adds the matching page by itself
        if locale in texts:
            update(texts[locale], **text)
        else:
            texts[locale] = create("appStoreVersionLocalizations", {"locale": locale, **text}, appStoreVersion=ref("appStoreVersions", version["id"]))
        pictures = sorted((STORE / "screenshots" / page.get("screenshots", locale)).glob("*.jpg"))
        owner = texts[locale]["id"]
        sets = every(f"/v1/appStoreVersionLocalizations/{owner}/appScreenshotSets")
        current = []
        for s in sets:
            shots = every(f"/v1/appScreenshotSets/{s['id']}/appScreenshots")
            current += [(x["attributes"]["fileName"], x["attributes"]["fileSize"]) for x in shots]
        if not pictures or current == [(p.name, p.stat().st_size) for p in pictures]:
            continue
        for s in sets:
            call("DELETE", f"/v1/appScreenshotSets/{s['id']}")
        shots = create("appScreenshotSets", {"screenshotDisplayType": "APP_IPHONE_67"}, appStoreVersionLocalization=ref("appStoreVersionLocalizations", owner))
        ids = [upload("appScreenshots", p, appScreenshotSet=ref("appScreenshotSets", shots["id"])) for p in pictures]
        call("PATCH", f"/v1/appScreenshotSets/{shots['id']}/relationships/appScreenshots", {"data": [{"type": "appScreenshots", "id": i} for i in ids]})
        print(f"  {len(ids)} pictures")


def review_detail(version_id):
    found = call("GET", f"/v1/appStoreVersions/{version_id}/appStoreReviewDetail", ok_missing=True)
    return found and found.get("data")


def contact():
    """Roni's review contact, from Orbit's page to every game. These logs are public: no value and no answer of Apple's is printed."""
    fields = ("contactFirstName", "contactLastName", "contactPhone", "contactEmail")
    orbit = {"id": "6775461355"}
    details = (review_detail(v["id"]) for v in every(f"/v1/apps/{orbit['id']}/appStoreVersions", **{"filter[platform]": "IOS"}))
    known = next((d["attributes"] for d in details if d and all(d["attributes"].get(f) for f in fields)), None)
    if not known:
        raise SystemExit("Orbit has no complete review contact")
    wanted = {f: known[f] for f in fields} | {"demoAccountRequired": False}
    for folder in sorted((ROOT / "store").iterdir()):
        bundle = json.loads((folder / "listing.json").read_text(encoding="utf-8"))["bundleId"]
        app = call("GET", "/v1/apps", **{"filter[bundleId]": bundle})["data"][0]
        version = draft_version(app)
        have = review_detail(version["id"])
        try:
            if have:
                call("PATCH", f"/v1/appStoreReviewDetails/{have['id']}", {"data": {"type": "appStoreReviewDetails", "id": have["id"], "attributes": wanted}})
            else:
                create("appStoreReviewDetails", wanted, appStoreVersion=ref("appStoreVersions", version["id"]))
        except SystemExit:
            raise SystemExit(f"{folder.name}: Apple refused the contact") from None
        now = review_detail(version["id"])["attributes"]
        print(" ", folder.name, "contact filled in" if all(now.get(f) == known[f] for f in fields) and not now.get("demoAccountRequired") else "NOT complete")


def testflight():
    """An internal group: no review, no strangers, and every new build reaches it by itself. These logs are public: no name and no address is printed."""
    app, owner = the_app(), {}

    def reason(e):
        text = str(e)
        for personal in filter(None, (owner.get(k) for k in ("username", "email", "firstName", "lastName"))):
            text = text.replace(personal, "...")
        return re.sub(r"[^\s\"']+@[^\s\"']+", "...", text)[:400]

    try:
        owner.update(next(u["attributes"] for u in every("/v1/users") if "ACCOUNT_HOLDER" in u["attributes"]["roles"]))
        group = next((g for g in every("/v1/betaGroups", **{"filter[app]": app["id"]}) if g["attributes"]["isInternalGroup"]), None)
        if not group:
            group = create("betaGroups", {"name": "Our own phones", "isInternalGroup": True, "hasAccessToAllBuilds": True}, app=ref("apps", app["id"]))
        inside = f"/v1/betaGroups/{group['id']}/betaTesters"
        have = every(inside)
        known = [] if have else call("GET", "/v1/betaTesters", limit=200, **{"filter[email]": owner["username"]})["data"]
    except SystemExit as e:
        raise SystemExit(reason(e)) from None
    if not have:  # somebody new, or somebody Apple already knows as a tester of another app
        ways = [lambda: create("betaTesters", {"email": owner["username"], "firstName": owner["firstName"], "lastName": owner["lastName"]}, betaGroups={"data": [{"type": "betaGroups", "id": group["id"]}]})]
        ways += [lambda id=t["id"]: call("POST", f"/v1/betaGroups/{group['id']}/relationships/betaTesters", {"data": [{"type": "betaTesters", "id": id}]}) for t in known]
        for number, way in enumerate(ways, 1):
            try:
                way()
                break
            except SystemExit as e:
                print(f"  way {number} of {len(ways)}: {reason(e)}")
        have = every(inside)
    newest = call("GET", "/v1/builds", limit=1, sort="-uploadedDate", **{"filter[app]": app["id"]})["data"]
    print("  testers:", len(have), "| every new build by itself:", group["attributes"].get("hasAccessToAllBuilds"), "| newest build:", f"{newest[0]['attributes']['version']} {newest[0]['attributes']['processingState']}" if newest else "none")
    if not have:
        raise SystemExit("Nobody is in the test group: add the account holder by hand, in App Store Connect under TestFlight")


def countries():
    """Read only: where the game is sold, as Apple stores it."""
    app = the_app()
    found = call("GET", f"/v1/apps/{app['id']}/appAvailabilityV2", ok_missing=True)
    if not (found or {}).get("data"):
        print("  no availability yet")
        return
    print("  new countries by themselves:", found["data"]["attributes"].get("availableInNewTerritories"))
    page = call("GET", f"/v2/appAvailabilities/{found['data']['id']}/territoryAvailabilities", ok_missing=True, include="territory", limit=200)
    rows = (page or {}).get("data", [])
    kinds = {}
    for r in rows:
        where = ((r["relationships"].get("territory") or {}).get("data") or {}).get("id", "?")
        kinds.setdefault((r["attributes"].get("available"), tuple(r["attributes"].get("contentStatuses") or [])), []).append(where)
    print("  rows", len(rows))
    for (sold, why), places in kinds.items():
        print("  available" if sold else "  not available", len(places), list(why), " ".join(sorted(places)))


def territories(app):
    """The countries an app is sold in, or None if that was never set."""
    found = call("GET", f"/v1/apps/{app['id']}/appAvailabilityV2", ok_missing=True)
    if not (found or {}).get("data"):
        return None
    path = f"/v2/appAvailabilities/{found['data']['id']}/territoryAvailabilities"
    if not call("GET", path, ok_missing=True):
        return None
    rows = every(path, include="territory")
    return sorted(r["relationships"]["territory"]["data"]["id"] for r in rows if r["attributes"]["available"])


def setup():
    """Once per game: category, content rights, free of charge, and the same countries as Loop the Sheep."""
    pages, app, info = plan_of("listing.json"), the_app(), None
    if app["attributes"].get("contentRightsDeclaration") != "DOES_NOT_USE_THIRD_PARTY_CONTENT":
        update(app, contentRightsDeclaration="DOES_NOT_USE_THIRD_PARTY_CONTENT")
    info, (one, two) = draft_info(app), pages["category"]
    call("PATCH", f"/v1/appInfos/{info['id']}", {"data": {"type": "appInfos", "id": info["id"], "relationships": {
        "primaryCategory": ref("appCategories", "GAMES"), "primarySubcategoryOne": ref("appCategories", one), "primarySubcategoryTwo": ref("appCategories", two)}}})
    print("  category", one, two)
    schedule = call("GET", f"/v1/apps/{app['id']}/appPriceSchedule", ok_missing=True)
    # An app without a price has an empty schedule, whose prices "don't exist".
    prices = (schedule or {}).get("data") and call("GET", f"/v1/appPriceSchedules/{schedule['data']['id']}/manualPrices", ok_missing=True)
    if (prices or {}).get("data"):
        print("  price was set before")
    else:
        free = next(p for p in every(f"/v1/apps/{app['id']}/appPricePoints", **{"filter[territory]": "USA"}) if float(p["attributes"]["customerPrice"]) == 0)
        create("appPriceSchedules", app=ref("apps", app["id"]), baseTerritory=ref("territories", "USA"), manualPrices={"data": [{"type": "appPrices", "id": "${free}"}]},
               included=[{"type": "appPrices", "id": "${free}", "attributes": {"startDate": None}, "relationships": {"appPricePoint": ref("appPricePoints", free["id"])}}])
        print("  free of charge")
    first = call("GET", "/v1/apps", **{"filter[bundleId]": "com.ronikriger.loopsheep"})["data"][0]
    wanted, have = territories(first), territories(app)
    if have is None:
        if not wanted:
            raise SystemExit("Loop the Sheep has no countries to copy")
        # Apple wants every country named, also the ones where the game isn't sold.
        world = sorted(t["id"] for t in every("/v1/territories"))
        create("appAvailabilities", {"availableInNewTerritories": False}, api=2, app=ref("apps", app["id"]),
               territoryAvailabilities={"data": [{"type": "territoryAvailabilities", "id": f"${{{t}}}"} for t in world]},
               included=[{"type": "territoryAvailabilities", "id": f"${{{t}}}", "attributes": {"available": t in wanted}, "relationships": {"territory": ref("territories", t)}} for t in world])
        have = territories(app)
    if have != wanted:
        raise SystemExit(f"Sold in {len(have or [])} countries, but Loop the Sheep in {len(wanted or [])}")
    print(f"  sold in {len(have)} countries, the same as Loop the Sheep")


def attach():
    pages, app = plan_of("listing.json"), the_app()
    version = draft_version(app)
    for _ in range(60):
        builds = call("GET", "/v1/builds", limit=1, sort="-uploadedDate", **{
            "filter[app]": app["id"], "filter[preReleaseVersion.version]": pages["version"], "filter[version]": pages["build"]})["data"]
        if builds and builds[0]["attributes"]["processingState"] == "VALID":
            break
        if builds and builds[0]["attributes"]["processingState"] in ("FAILED", "INVALID"):
            raise SystemExit("Apple rejected the uploaded build while processing it")
        print("waiting for Apple to process the build")
        time.sleep(30)
    else:
        raise SystemExit("The build has not appeared yet. Run attach again later.")
    call("PATCH", f"/v1/appStoreVersions/{version['id']}/relationships/build", ref("builds", builds[0]["id"]))
    print("build", pages["version"], pages["build"], "attached")
    detail = review_detail(version["id"])
    if detail:
        update(detail, notes=pages["reviewNotes"])
    else:  # the contact and the test login come along from the version before
        older = every(f"/v1/apps/{app['id']}/appStoreVersions", **{"filter[platform]": "IOS"})
        before = next((d for d in (review_detail(v["id"]) for v in older) if d), {"attributes": {}})
        create("appStoreReviewDetails", {k: v for k, v in before["attributes"].items() if v is not None} | {"notes": pages["reviewNotes"]},
               appStoreVersion=ref("appStoreVersions", version["id"]))
        print("  review notes added", "" if before["attributes"] else "(the contact and a test login: by hand, in App Store Connect)")


def take_back(app, kinds):
    for s in every("/v1/reviewSubmissions", **{"filter[app]": app["id"], "filter[state]": kinds}):
        call("PATCH", f"/v1/reviewSubmissions/{s['id']}", {"data": {"type": "reviewSubmissions", "id": s["id"], "attributes": {"canceled": True}}})
        for _ in range(30):
            state = call("GET", f"/v1/reviewSubmissions/{s['id']}")["data"]["attributes"]["state"]
            if state != "CANCELING":
                break
            time.sleep(10)
        print("took back the submission of", s["attributes"].get("submittedDate"), "->", state)


def unlock():
    take_back(the_app(), "UNRESOLVED_ISSUES,READY_FOR_REVIEW")


def withdraw():  # only while it waits: once Apple is looking at it, its answer is worth more
    pages, app = plan_of("listing.json"), the_app()
    state = newest_version(app)["attributes"]["appStoreState"]
    if state != "WAITING_FOR_REVIEW":
        raise SystemExit(f"Nothing taken back: the newest version is {state}")
    new = call("GET", "/v1/builds", limit=1, **{"filter[app]": app["id"], "filter[preReleaseVersion.version]": pages["version"], "filter[version]": pages["build"]})["data"]
    if not new or new[0]["attributes"]["processingState"] != "VALID":
        raise SystemExit(f"Nothing taken back: build {pages['build']} is not ready at Apple yet")
    take_back(app, "WAITING_FOR_REVIEW")
    print("version", newest_version(app)["attributes"]["appStoreState"])


def submit():
    app = the_app()
    version = draft_version(app)
    unlock()
    submission = create("reviewSubmissions", {"platform": "IOS"}, app=ref("apps", app["id"]))
    owner = ref("reviewSubmissions", submission["id"])
    create("reviewSubmissionItems", reviewSubmission=owner, appStoreVersion=ref("appStoreVersions", version["id"]))
    for group in every(f"/v1/apps/{app['id']}/subscriptionGroups"):
        draft = find_draft(f"/v1/subscriptionGroups/{group['id']}")
        if draft:
            create("reviewSubmissionItems", reviewSubmission=owner, subscriptionGroupVersion=ref("subscriptionGroupVersions", draft["id"]))
        for s in every(f"/v1/subscriptionGroups/{group['id']}/subscriptions"):
            draft = find_draft(f"/v1/subscriptions/{s['id']}")
            if draft:
                create("reviewSubmissionItems", reviewSubmission=owner, subscriptionVersion=ref("subscriptionVersions", draft["id"]))
                print("  with", s["attributes"]["productId"])
    for p in every(f"/v1/apps/{app['id']}/inAppPurchasesV2"):
        draft = find_draft(f"/v2/inAppPurchases/{p['id']}")
        if draft:
            create("reviewSubmissionItems", reviewSubmission=owner, inAppPurchaseVersion=ref("inAppPurchaseVersions", draft["id"]))
            print("  with", p["attributes"]["productId"])
    call("PATCH", f"/v1/reviewSubmissions/{submission['id']}", {"data": {"type": "reviewSubmissions", "id": submission["id"], "attributes": {"submitted": True}}})
    print("submitted to App Review")


def creative_pictures(app):
    """store/creative/<language>-<header|search>, uploaded once each. A changed file counts as a new picture.

    en-header.jpg serves every kind of English. pt-BR-header.jpg serves only Brazil."""
    library = call("GET", f"/v1/apps/{app['id']}/assetLibrary")["data"]["id"]
    have = {i["attributes"].get("referenceName"): i
            for i in every(f"/v1/appAssetLibraries/{library}/images", **{"filter[category]": "CREATIVE_ASSETS"})}
    pictures = {}
    for path in sorted((STORE / "creative").iterdir()):
        data = path.read_bytes()
        name = f"{path.stem} {hashlib.md5(data).hexdigest()[:6]}"
        item = have.get(name)
        if not item:
            item = create("appAssetLibraryImages", {"category": "CREATIVE_ASSETS", "fileName": path.name, "fileSize": len(data), "referenceName": name},
                          assetLibrary=ref("appAssetLibraries", library))
            for part in item["attributes"]["uploadOperations"]:
                requests.request(part["method"], part["url"], data=data[part["offset"]:part["offset"] + part["length"]], timeout=180,
                                 headers={h["name"]: h["value"] for h in part["requestHeaders"]}).raise_for_status()
            call("PATCH", f"/v1/appAssetLibraryImages/{item['id']}", {"data": {
                "type": "appAssetLibraryImages", "id": item["id"], "attributes": {"uploaded": True}}})
        for _ in range(40):
            item = call("GET", f"/v1/appAssetLibraryImages/{item['id']}")["data"]
            if item["attributes"]["state"] not in ("AWAITING_UPLOAD", "UPLOAD_COMPLETE"):
                break
            time.sleep(4)
        print(" ", name, item["attributes"]["state"], item["attributes"].get("specId"), item["attributes"].get("stateDetails") or "")
        pictures[path.stem] = item
    return pictures


def creative():
    """The page header and the search picture for iOS 27. Apple reviews them on their own, without a new version."""
    app = the_app()
    new = [i for i in creative_pictures(app).values() if i["attributes"]["state"] in ("COMPLETE", "PREPARE_FOR_SUBMISSION")]
    if not new:
        return print("  nothing new to send")
    submission = create("reviewSubmissions", {"platform": "IOS"}, app=ref("apps", app["id"]))
    for i in new:
        create("reviewSubmissionItems", reviewSubmission=ref("reviewSubmissions", submission["id"]), appAssetLibraryImage=ref("appAssetLibraryImages", i["id"]))
    call("PATCH", f"/v1/reviewSubmissions/{submission['id']}", {"data": {"type": "reviewSubmissions", "id": submission["id"], "attributes": {"submitted": True}}})
    print(f"  {len(new)} pictures sent to App Review")


def place():
    """Put the approved pictures on the live page."""
    app = the_app()
    version, pictures = newest_version(app), creative_pictures(app)
    print("  on version", version["attributes"]["versionString"], version["attributes"]["appStoreState"])
    for l in every(f"/v1/appStoreVersions/{version['id']}/appStoreVersionLocalizations"):
        locale = l["attributes"]["locale"]
        for kind, name in (("PRODUCT_PAGE_HEADER_ASSET", "header"), ("APP_STORE_SEARCH_RESULTS_ASSET", "search")):
            picture = pictures.get(f"{locale}-{name}") or pictures.get(f"{locale.split('-')[0]}-{name}")
            if picture:
                create("appAssetLibraryPlacements", {"placementType": kind}, image=ref("appAssetLibraryImages", picture["id"]),
                       appStoreVersionLocalization=ref("appStoreVersionLocalizations", l["id"]))
                print("  placed", locale, name)


def the_event(app, plan):
    return next((e for e in every(f"/v1/apps/{app['id']}/appEvents")
                 if e["attributes"].get("referenceName") == plan["referenceName"]), None)


def event():
    app, plan = the_app(), plan_of("event.json")
    wanted = {k: plan[k] for k in ("referenceName", "badge", "deepLink", "purchaseRequirement", "primaryLocale", "priority", "purpose")}
    everywhere = [t["id"] for t in every("/v1/territories")]
    wanted["territorySchedules"] = [{"territories": everywhere, **{k: plan[k] for k in ("publishStart", "eventStart", "eventEnd")}}]
    item = the_event(app, plan)
    if not item:
        item = create("appEvents", wanted, app=ref("apps", app["id"]))
        print("  created", plan["referenceName"])
    elif item["attributes"].get("eventState") not in ("DRAFT", "REJECTED", "READY_FOR_REVIEW"):
        return print("  already", item["attributes"].get("eventState"))
    else:
        call("PATCH", f"/v1/appEvents/{item['id']}", {"data": {"type": "appEvents", "id": item["id"], "attributes": wanted}})
    have = {l["attributes"]["locale"]: l for l in every(f"/v1/appEvents/{item['id']}/localizations")}
    for locale, words in plan["pages"].items():
        if locale in have:
            update(have[locale], **words)
        else:
            have[locale] = create("appEventLocalizations", {"locale": locale, **words}, appEvent=ref("appEvents", item["id"]))
            print("  added", locale)
        done = {x["attributes"]["appEventAssetType"] for x in every(f"/v1/appEventLocalizations/{have[locale]['id']}/appEventScreenshots")}
        for kind, name in (("EVENT_CARD", "card.jpg"), ("EVENT_DETAILS_PAGE", "details.jpg")):
            if kind not in done:
                upload("appEventScreenshots", STORE / "event" / name, extra={"appEventAssetType": kind},
                       appEventLocalization=ref("appEventLocalizations", have[locale]["id"]))
    print("  event", call("GET", f"/v1/appEvents/{item['id']}")["data"]["attributes"].get("eventState"))


def event_submit():
    app, plan = the_app(), plan_of("event.json")
    item = the_event(app, plan)
    submission = create("reviewSubmissions", {"platform": "IOS"}, app=ref("apps", app["id"]))
    create("reviewSubmissionItems", reviewSubmission=ref("reviewSubmissions", submission["id"]), appEvent=ref("appEvents", item["id"]))
    call("PATCH", f"/v1/reviewSubmissions/{submission['id']}", {"data": {"type": "reviewSubmissions", "id": submission["id"], "attributes": {"submitted": True}}})
    print("event sent to App Review")


# --- the suggestion to Apple's editors -------------------------------------------

LINKS = {"relatedApps": "apps", "supportedTerritories": "territories"}
WHOLE = {"include": ",".join(LINKS), "limit[relatedApps]": 50, "limit[supportedTerritories]": 200}  # without limits Apple may leave some out


def plain(value):
    """For comparing: Apple may write dates in its own time zone and lists in its own order, and leave out what is false."""
    if isinstance(value, list):
        return sorted(str(v).upper() for v in value)  # Apple turns en-US into EN-US
    if isinstance(value, str) and re.match(r"\d{4}-\d\d-\d\dT", value):
        return datetime.datetime.fromisoformat(value.replace("Z", "+00:00"))
    return value.replace("\r\n", "\n").strip() if isinstance(value, str) else value or None


def differing(have, wanted):
    return [k for k in wanted if plain(have.get(k)) != plain(wanted[k])]


def flat(item):
    links = item.get("relationships") or {}
    return {**item["attributes"], "id": item["id"], **{k: [x["id"] for x in (links.get(k) or {}).get("data") or []] for k in LINKS}}


def nomination_body(fields, **id):
    parts = {"attributes": {k: v for k, v in fields.items() if k not in LINKS},
             "relationships": {k: {"data": [{"type": LINKS[k], "id": i} for i in v]} for k, v in fields.items() if k in LINKS}}
    return {"data": {"type": "nominations", **id, **{k: v for k, v in parts.items() if v}}}


def nomination():
    """The app, what the file wants, and what Apple has under that name, or None. Stops where a second suggestion could come from."""
    app, plan = the_app(), plan_of("nomination.json")
    places = plan.pop("territories")
    there = [flat(n) for state in ("DRAFT", "SUBMITTED", "ARCHIVED") for n in every("/v1/nominations", **WHOLE, **{"filter[relatedApps]": app["id"], "filter[state]": state})]  # Apple takes one state at a time
    ours = [n for n in there if plain(n.get("name")) == plain(plan["name"])]
    have = min(ours, key=lambda n: ["SUBMITTED", "ARCHIVED", "DRAFT"].index(n["state"]), default=None)  # what went out counts before a draft
    others = [f"{n['state']} for {(n.get('publishStartDate') or 'no date')[:10]}" for n in there if n["state"] != "ARCHIVED"]
    if have and have["state"] == "ARCHIVED":
        raise SystemExit("Nothing changed: this suggestion is in the archive at Apple. Bring it back or delete it in App Store Connect first.")
    if others and not have:
        raise SystemExit(f"Nothing changed: Apple has a suggestion for this app under another name ({', '.join(others)}). Rename or delete it in App Store Connect first.")
    return app, {**plan, "relatedApps": [app["id"]], "supportedTerritories": places}, have


def nomination_now(app, wanted, id):
    """Reads back what Apple has. The log is public, so of a text that differs only the field is named: somebody may have typed an address there."""
    have = flat(call("GET", f"/v1/nominations/{id}", **WHOLE)["data"]) if id else {**wanted, "state": "NOT AT APPLE YET"}
    apps = [app["attributes"]["name"] if i == app["id"] else i for i in have["relatedApps"]]
    print(f"nomination {have['state']}, {have['type']}: {have['name']}")
    print(f"nomination from {have['publishStartDate']} to {have.get('publishEndDate')}, {len(have['supportedTerritories'])} countries, for", *apps)
    if id:
        new = differing(have, wanted)
        if "locales" in new:
            print("nomination languages at Apple:", *(have.get("locales") or ["none"]))
        print("nomination", "differs from the file: " + ", ".join(new) if new else "texts and all other fields are the same as in the file")
    return have["state"]


def nominate():
    app, wanted, have = nomination()
    if not have:
        print("nomination", "would become a new draft" if DRY else "is new at Apple, making the draft")
        return nomination_now(app, wanted, None if DRY else call("POST", "/v1/nominations", nomination_body({**wanted, "submitted": False}), once=True)["data"]["id"])
    new = differing(have, wanted)
    if have["state"] == "SUBMITTED":
        fixed = [k for k in new if k in ("type", "relatedApps")]  # Apple takes everything else also after it was sent
        new = [k for k in new if k not in fixed]
        print("nomination was already sent on", have.get("submittedDate"), *(["and keeps its", ", ".join(fixed)] if fixed else []))
    print("nomination", "would change:" if DRY else "changes:", ", ".join(new) or "nothing")
    if new and not DRY:
        call("PATCH", f"/v1/nominations/{have['id']}", nomination_body({**{k: wanted[k] for k in new}, "submitted": have["state"] == "SUBMITTED"}, id=have["id"]))  # Apple wants to hear with every change whether it is sent; this step never sends
    nomination_now(app, wanted, have["id"])


def nominate_send():
    app, wanted, have = nomination()
    if have and have["state"] == "SUBMITTED":
        print("nomination was already sent on", have.get("submittedDate"), "so there is nothing to do")
        return nomination_now(app, wanted, have["id"])
    new = differing(have, wanted) if have else []
    wrong = "there is no draft" if not have else "the draft is not what the file says: " + ", ".join(new) if new else ""
    if wrong and not DRY:
        raise SystemExit(f"Nothing sent: {wrong}. The step nominate comes first.")
    print("nomination", f"would not be sent, {wrong}" if wrong else "would be sent" if DRY else "goes to Apple's editors")
    if not DRY:
        call("PATCH", f"/v1/nominations/{have['id']}", nomination_body({"submitted": True}, id=have["id"]))
    state = nomination_now(app, wanted, have and have["id"])
    if state != "SUBMITTED" and not DRY:
        raise SystemExit(f"nomination: Apple took it, but still calls it {state}. Run nominate-send again to see whether it went out.")


if __name__ == "__main__":
    steps = {f.__name__: f for f in (check, overview, register, leaderboards, products, listing, contact, countries, setup, attach, testflight, submit, unlock, withdraw, event, event_submit, nominate, nominate_send, creative, place)}
    chosen = [s.replace("-", "_") for s in sys.argv[1:]] or ["check"]
    if any(s not in steps for s in chosen):
        raise SystemExit(__doc__)
    for s in chosen:
        print(f"== {s}")
        steps[s]()
