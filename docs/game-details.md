# Every goal, boost, upgrade and look

Copied from the code. `at` is the stage or rank from which something appears, `max` how often it can be picked.

## loopsheep
```js
  goals: [
    { stat: 'sheep', total: true, text: 'Loop {n} sheep', steps: [20, 60, 150, 300, 600] },
    { stat: 'one', text: 'Loop {n} in a single loop', steps: [3, 4, 5, 6, 7, 8] },
    { stat: 'day', text: 'Reach day {n}', steps: [2, 4, 6, 8, 10, 13, 16] },
    { stat: 'score', text: 'Score {n} in one round', steps: [80, 200, 400, 800, 1300, 2000] },
    { stat: 'gold', total: true, text: 'Catch {n} golden sheep', steps: [1, 3, 8, 15, 30] },
    { stat: 'chain', text: 'Get {n} loops in a row', steps: [3, 5, 7, 10, 14] },
  ],
  boosts: [
    { id: "rope", name: "Long rope", text: "18% more rope", max: 3 },
    { id: "clock", name: "Extra time", text: "5 more seconds every day", max: 3 },
    { id: "heart", name: "Extra heart", text: "One more mistake", max: 3 },
    { id: "gold", name: "Golden flock", text: "More golden sheep", max: 2 },
    { id: "calm", name: "Calm sheep", text: "They walk slower and don’t run away", max: 2 },
    { id: "big", name: "Big loops pay", text: "Half as much again for 5 or more", max: 2, at: 2 },
    { id: "iron", name: "Iron rope", text: "Bulls and hedges can’t break it", max: 1, at: 3 },
    { id: "call", name: "Dinner bell", text: "Sheep follow while you draw. So do wolves", max: 1, at: 5 },
    { id: "pass", name: "Wolf whisperer", text: "One wolf a day is forgiven", max: 1, at: 8 },
  ],
  upgrades: [
    { id: "rope", name: "Rope maker", text: "A longer rope" },
    { id: "clock", name: "Early riser", text: "More time every day" },
    { id: "gold", name: "Gold nose", text: "More golden sheep" },
  ],
  looks: [
    { name: 'Meadow', at: 1, dot: '#a5d64c', bg: '#a5d64c', tuft: '#8abf33', rope: '#8a3b12' },
    { name: 'Heather', at: 3, dot: '#b79be8', bg: '#b79be8', tuft: '#9b7bd6', rope: '#4a1f6b' },
    { name: 'Harvest', at: 6, dot: '#f5b83d', bg: '#f5b83d', tuft: '#dc9a1f', rope: '#7a1f2b' },
    { name: 'Snowfield', at: 10, dot: '#c5e4f2', bg: '#c5e4f2', tuft: '#a3cde2', rope: '#c22f2f' },
    { name: 'Mars', at: 15, dot: '#e8785a', bg: '#e8785a', tuft: '#cf5c3f', rope: '#35183f' },
  ],
```

## cuddlepile
```js
  goals: [
    { stat: 'merges', total: true, text: 'Merge {n} times', steps: [25, 100, 300, 700, 1500] },
    { stat: 'night', text: 'Reach night {n}', steps: [2, 3, 4, 5, 6, 8, 10] },
    { stat: 'aimed', total: true, text: 'Send {n} straight to a friend', steps: [10, 40, 120, 300] },
    { stat: 'chain', text: 'Get a x{n} chain', steps: [3, 4, 5, 6, 8] },
    { stat: 'home', total: true, text: 'Bring {n} friends home', steps: [2, 8, 20, 50, 100] },
    { stat: 'score', text: 'Score {n} in one round', steps: [1000, 2500, 5000, 8000, 12000] },
    { stat: 'melted', total: true, text: 'Melt {n} snowballs', steps: [3, 12, 30, 80] },
  ],
  boosts: [
    { id: "wide", name: "More room", text: "A wider ring", max: 3 },
    { id: "wait", name: "Patience", text: "Half a second more at the edge", max: 2 },
    { id: "warm", name: "Roaring fire", text: "Warmth reaches further", max: 2 },
    { id: "tidy", name: "Tidy up", text: "Sends all chicks, mice and snowballs away now", max: 9 },
    { id: "chain", name: "Chain reaction", text: "Chains pay double", max: 2 },
    { id: "grown", name: "Bigger friends", text: "More big animals to send", max: 2, at: 2 },
    { id: "shovel", name: "Snow shovel", text: "Half the snowballs", max: 1, at: 3 },
    { id: "still", name: "Still air", text: "Half the wind, half the gusts", max: 1, at: 5 },
    { id: "easy", name: "Small wish", text: "One animal less every night", max: 1, at: 8 },
  ],
  upgrades: [
    { id: "wide", name: "Bigger clearing", text: "A wider ring" },
    { id: "wait", name: "Thick fur", text: "More patience at the edge" },
    { id: "warm", name: "Dry wood", text: "Warmth reaches further" },
  ],
  looks: [
    { name: 'Snowy day', at: 1, dot: '#bfe3f2', sky: ['#a9d6ec', '#e6f5fa'], floor: '#f7fcfe', ring: '#7db8d3' },
    { name: 'Cherry', at: 3, dot: '#ffc2d4', sky: ['#ffb3c9', '#fff0f4'], floor: '#fffafb', ring: '#e8829f' },
    { name: 'Lagoon', at: 6, dot: '#7fe0cf', sky: ['#6fd8c6', '#e0fbf5'], floor: '#f6fffd', ring: '#2fa893' },
    { name: 'Honey', at: 10, dot: '#ffd98a', sky: ['#ffd077', '#fff6e0'], floor: '#fffdf6', ring: '#d99a2b' },
    { name: 'Lilac', at: 15, dot: '#cdbbf5', sky: ['#c0abf2', '#f3eeff'], floor: '#fdfcff', ring: '#8f74d8' },
  ],
```

## gumpanic
```js
  goals: [
    { stat: 'big', total: true, text: 'Blow {n} big bubbles', steps: [10, 40, 100, 250, 500] },
    { stat: 'level', text: 'Reach level {n}', steps: [3, 5, 7, 10, 13, 16, 20] },
    { stat: 'stars', total: true, text: 'Swallow {n} stars', steps: [3, 12, 30, 80, 200] },
    { stat: 'size', text: 'Fill {n}% of the box with one bubble', steps: [12, 16, 20, 24, 28] },
    { stat: 'score', text: 'Score {n} in one round', steps: [500, 1200, 2000, 3000, 4500, 7000] },
    { stat: 'close', total: true, text: 'Have {n} close calls', steps: [3, 10, 25, 60] },
    { stat: 'streak', text: '{n} big bubbles in a row', steps: [3, 5, 7, 9, 12] },
  ],
  boosts: [
    { id: "air", name: "Deep breath", text: "2 more breaths every level", max: 3 },
    { id: "life", name: "Extra life", text: "One more mistake", max: 3 },
    { id: "slow", name: "Sleepy wasps", text: "They fly 12% slower", max: 3 },
    { id: "fast", name: "Strong lungs", text: "Bubbles grow 20% faster", max: 2 },
    { id: "greed", name: "Greedy gum", text: "Big bubbles pay a quarter more", max: 3 },
    { id: "star", name: "Star shower", text: "One more star every level", max: 2, at: 2 },
    { id: "tough", name: "Thick gum", text: "The first sting each level doesn’t pop", max: 1, at: 3 },
    { id: "tacks", name: "Tidy room", text: "Half the tacks", max: 1, at: 5 },
    { id: "goal", name: "Small box", text: "Fill 4% less", max: 2, at: 8 },
  ],
  upgrades: [
    { id: "air", name: "Big lungs", text: "More breaths" },
    { id: "fast", name: "Quick breath", text: "Bubbles grow faster" },
    { id: "slow", name: "Honey pots", text: "Slower wasps" },
  ],
  looks: [
    { name: 'Bubblegum', at: 1, dot: '#ff5fa2', gum: ['#ff5fa2', '#ff8fbf', '#b967ff', '#4cc9f0', '#ffb347', '#59d98e'], box: '#ffdf94' },
    { name: 'Mint', at: 3, dot: '#3fcf9f', gum: ['#3fcf9f', '#7be8c4', '#2ba6a0', '#b8f0a0'], box: '#ffe3ee' },
    { name: 'Cola', at: 6, dot: '#a04a2c', gum: ['#a04a2c', '#c96f3f', '#e8a05a', '#d6343c'], box: '#d3ecf7' },
    { name: 'Blueberry', at: 10, dot: '#4a5be0', gum: ['#4a5be0', '#7a88ff', '#8a4fd8', '#38b6ff'], box: '#ffe08a' },
    { name: 'Lava', at: 15, dot: '#ff4a1f', gum: ['#ff4a1f', '#ff8a1f', '#ffc21f', '#e0245e'], box: '#e9d6ff' },
  ],
```

## dangle
```js
  goals: [
    { stat: 'lamps', total: true, text: 'Pass {n} lanterns', steps: [20, 80, 200, 400, 800] },
    { stat: 'skips', text: 'Skip {n} lanterns in one round', steps: [2, 5, 10, 16, 24] },
    { stat: 'flies', total: true, text: 'Catch {n} fireflies', steps: [10, 40, 100, 250, 500] },
    { stat: 'stage', text: 'Reach stage {n}', steps: [2, 3, 4, 5, 6, 8, 10] },
    { stat: 'score', text: 'Score {n} in one round', steps: [25, 60, 120, 200, 350, 600] },
    { stat: 'sharp', total: true, text: 'Let go perfectly {n} times', steps: [5, 20, 60, 150] },
    { stat: 'combo', text: 'Skip {n} times in a row', steps: [2, 3, 4, 5, 6] },
  ],
  boosts: [
    { id: "net", name: "Safety net", text: "Catches you once", max: 3 },
    { id: "burn", name: "Slow wicks", text: "Lanterns last 25% longer", max: 2 },
    { id: "reach", name: "Long thread", text: "Reach lanterns further away", max: 2 },
    { id: "lure", name: "Firefly lure", text: "They come to you", max: 2 },
    { id: "skip", name: "Show-off", text: "One more point per skip", max: 3 },
    { id: "light", name: "Feather", text: "You fall more slowly", max: 2, at: 2 },
    { id: "bats", name: "Bat friend", text: "Bats leave you alone", max: 1, at: 3 },
    { id: "oil", name: "Lamp oil", text: "See more in the dark", max: 1, at: 5 },
    { id: "gold", name: "Golden flies", text: "Fireflies are worth 2", max: 1, at: 8 },
  ],
  upgrades: [
    { id: "reach", name: "Silk glands", text: "A longer reach" },
    { id: "burn", name: "Good wax", text: "Lanterns last longer" },
    { id: "lure", name: "Sweet smell", text: "Fireflies come closer" },
  ],
  looks: [
    { name: 'Coral', at: 1, dot: '#ff6f61', body: '#ff6f61', legs: '#ffd3c2', thread: '#fff4dc' },
    { name: 'Mint', at: 3, dot: '#5fe0b0', body: '#5fe0b0', legs: '#d4ffef', thread: '#b8ffe4' },
    { name: 'Bumble', at: 6, dot: '#ffd23f', body: '#ffd23f', legs: '#fff', thread: '#ffd23f', stripes: '#3a1c4a' },
    { name: 'Ghost', at: 10, dot: '#f4f1ff', body: '#f4f1ff', legs: '#cfc6ff', thread: '#cfc6ff' },
    { name: 'Neon', at: 15, dot: '#ff3df0', body: '#ff3df0', legs: '#3dfff0', thread: '#3dfff0', stripes: '#3dfff0' },
  ],
```

## cleancut
```js
  goals: [
    { stat: 'cuts', total: true, text: 'Good cuts: {n}', steps: [15, 50, 120, 250, 500] },
    { stat: 'perfect', total: true, text: 'Perfect cuts: {n}', steps: [1, 4, 10, 25, 50] },
    { stat: 'score', text: 'Score {n} in one round', steps: [20, 50, 100, 180, 300, 500] },
    { stat: 'stage', text: 'Reach stage {n}', steps: [2, 3, 4, 5, 6, 8, 10] },
    { stat: 'streak', text: '{n} close cuts in a row', steps: [3, 5, 8, 12, 16] },
    { stat: 'nailed', total: true, text: 'Cut past {n} nails', steps: [5, 15, 40, 80] },
  ],
  boosts: [
    { id: "hand", name: "Steady hand", text: "A bit more room for error", max: 3 },
    { id: "again", name: "Second try", text: "One bad cut is forgiven", max: 3 },
    { id: "clock", name: "No rush", text: "2 more seconds per cut", max: 2 },
    { id: "perfect", name: "Perfectionist", text: "Perfect cuts pay 5 more", max: 3 },
    { id: "wide", name: "Sharp eye", text: "More cuts count as perfect", max: 2 },
    { id: "slow", name: "Slow motion", text: "Shapes move 35% slower", max: 2, at: 2 },
    { id: "nails", name: "Pliers", text: "One nail less", max: 1, at: 3 },
    { id: "ghost", name: "Good memory", text: "Shapes stay visible longer", max: 1, at: 5 },
    { id: "dot", name: "Centre dot", text: "Shows the balance point", max: 1, at: 8 },
  ],
  upgrades: [
    { id: "hand", name: "Practice", text: "More room for error" },
    { id: "clock", name: "Calm", text: "More time per cut" },
    { id: "wide", name: "Better glasses", text: "More cuts count as perfect" },
  ],
  looks: [
    { name: 'Cutting mat', at: 1, dot: '#14694f', bg: '#14694f', paper: ['#ffd23f', '#ff7a5c', '#f7f3e8', '#8fd3ff', '#ffa7cf', '#c9f26b'], ink: '#123c2f' },
    { name: 'Denim', at: 3, dot: '#274b8f', bg: '#274b8f', paper: ['#ffb347', '#fff1d0', '#ff8fa3', '#9be8d8'], ink: '#14274d' },
    { name: 'Candy', at: 6, dot: '#e0447c', bg: '#e0447c', paper: ['#fff', '#ffe14a', '#8df0e0', '#ffc2dc'], ink: '#5c0f33' },
    { name: 'Chalkboard', at: 10, dot: '#30343b', bg: '#30343b', paper: ['#f5f5f0', '#ffd98a', '#a8d8ff', '#ffb3b3'], ink: '#23262b' },
    { name: 'Sunset', at: 15, dot: '#e8622c', bg: '#e8622c', paper: ['#ffe9c7', '#ffd23f', '#7fe3d4', '#4b2a78'], ink: '#4a1608' },
  ],
```
