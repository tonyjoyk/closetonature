// What the render wrapper (tools/render-species.mjs) shows for each species.
// idleCells: [label, clip or null, seconds into the clip]. idleGif: total
// seconds (a whole number of breaths, so it loops) and when each clip starts.
export const CONFIG = {
  gaur: {
    title: 'Gaur', gaitNote: 'heavy lateral-sequence walk, head low',
    uiClip: ['day, head toss', 'headToss', 2.3], mapClip: ['earFlick', 0.5],
    idleTitle: 'Signature idle: the head toss (one dip, one swing up, one hold)',
    idleCells: [['Stand (breathes, blinks)', null, 0], ['Ear flick', 'earFlick', 0.5], ['Sniffs the ground', 'sniffGround', 2], ['Head toss: the dip', 'headToss', 1.3], ['Head toss: up and held', 'headToss', 2.5], ['Head toss: settling', 'headToss', 4]],
    idleGif: { total: 16.8, plays: [[1, 'earFlick'], [4.6, 'headToss'], [11, 'tailSwish']] },
  },
  tahr: {
    title: 'Nilgiri tahr', gaitNote: 'sure-footed walk',
    uiClip: ['day, look-up', 'lookUp', 2.6], mapClip: ['earFlick', 0.4],
    idleTitle: 'Signature idle: the look-up with curved horns',
    idleCells: [['Stand (breathes, blinks)', null, 0], ['Ear flick', 'earFlick', 0.4], ['Tail flick', 'tailFlick', 0.4], ['Look-up: gathers', 'lookUp', 1], ['Look-up: held', 'lookUp', 2.6], ['Look-up: coming down', 'lookUp', 4.4]],
    idleGif: { total: 16, plays: [[1, 'earFlick'], [4.4, 'lookUp'], [11, 'tailFlick']] },
  },
  macaque: {
    title: 'Lion-tailed macaque', gaitNote: 'quadrupedal walk, tail tuft lags',
    uiClip: ['day, sit and groom', 'sitGroom', 4], mapClip: ['tailCurl', 0.9],
    idleTitle: 'Signature idle: sit and groom',
    idleCells: [['Stand (breathes, blinks)', null, 0], ['Tail curl', 'tailCurl', 0.9], ['Looks round', 'lookRound', 1.2], ['Sit and groom: sitting down', 'sitGroom', 1.2], ['Sit and groom: grooming', 'sitGroom', 4], ['Sit and groom: getting up', 'sitGroom', 6.9]],
    idleGif: { total: 18, plays: [[1, 'tailCurl'], [4.6, 'sitGroom'], [14, 'lookRound']] },
  },
  squirrel: {
    title: 'Malabar giant squirrel', gaitNote: 'scamper: a low bound, hind feet land together',
    uiClip: ['day, tail flick', 'tailFlick', 1.5], mapClip: ['sniff', 1],
    idleTitle: 'Signature idle: the tail flick',
    idleCells: [['Stand (breathes, blinks)', null, 0], ['Sniffs the air', 'sniff', 1], ['Tail sway', 'tailSway', 0.8], ['Tail flick: winds back', 'tailFlick', 0.9], ['Tail flick: over the back', 'tailFlick', 1.5], ['Tail flick: settles', 'tailFlick', 2.5]],
    idleGif: { total: 14, plays: [[1, 'sniff'], [5, 'tailFlick'], [9.6, 'tailSway']] },
  },
};
