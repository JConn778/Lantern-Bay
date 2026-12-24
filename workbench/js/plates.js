// The photographs, and what the page needs to know about each: the camera that took
// it (solved from the four corners of the glass, so the table plane in the scene lies
// exactly on the table in the picture), the part that must stay in view whatever the
// window's shape, and where things are in the picture. All positions are fractions of
// the picture, measured from its top left.
export const PLATES = {
  wide: {
    aspect: 16 / 9,
    off: 'plates/bench-wide-off.jpg', on: 'plates/bench-wide-on.jpg', gate: 'plates/gate-wide.jpg', gateOpen: 'plates/gate-wide-open.jpg',
    // a disc going in, and the same film backwards for it coming out; when in it the disc seats and the lid shuts, and how long it runs
    film: { in: 'plates/disc-in-wide', out: 'plates/disc-out-wide', seat: 3.2, shut: 5.1, len: 6.04 },
    cam: { pos: [0, 5.4875, 10.6817], look: [0, 0, -1.3111], fov: 52 },
    table: [10.4, 7.2634],
    safe: [0.13, 0.87, 0.17, 0.8],
    stereo: [0.105, 0.27, 0.205, 0.32],                      // the stereo and wallet on the tool chest, in the bench picture
    gateRect: { c: [0.207, 0.297], w: 0.29 },                // where the close-up's frame sits in the bench picture
    gateSafe: [0.12, 0.8, 0.1, 0.87],
    hot: {                                                   // in the close-up
      body: [0.153, 0.478, 0.2, 0.567],
      wallet: [[0.52, 0.455], [0.78, 0.62], [0.61, 0.865], [0.33, 0.61]],
      lcd: [[0.3262, 0.3617], [0.3608, 0.3528], [0.3622, 0.378], [0.3283, 0.3889]],
      lid: { c: [0.306, 0.292], r: [0.057, 0.03] },                 // the disc well under the lid
      knob: { c: [0.19, 0.317], r: 0.024 },
      walletAt: [0.56, 0.64],
      // the four discs showing in the wallet on the tool chest (left page top and bottom, right page top and bottom):
      // centre, half-width and half-height, and how far the wallet is turned
      discs: [{ c: [0.5336, 0.534], r: [0.0586, 0.047] }, { c: [0.4472, 0.6066], r: [0.0614, 0.0496] }, { c: [0.6512, 0.6109], r: [0.0648, 0.053] }, { c: [0.5624, 0.7091], r: [0.071, 0.0615] }],
      turn: 44,
    },
  },
  tall: {
    aspect: 9 / 16,
    off: 'plates/bench-tall-off.jpg', on: 'plates/bench-tall-on.jpg', gate: 'plates/gate-tall.jpg', gateOpen: 'plates/gate-tall-open.jpg',
    film: { in: 'plates/disc-in-tall', out: 'plates/disc-out-tall', seat: 3.0, shut: 4.9, len: 6.04 },
    cam: { pos: [0, 16.7044, 10.4352], look: [0, 0, -0.0315], fov: 50 },
    table: [6.2, 11.4709],
    safe: [0.12, 0.88, 0.14, 0.86],
    stereo: [0.14, 0.58, 0.095, 0.205],
    gateRect: { c: [0.276, 0.175], w: 0.27 },
    gateSafe: [0.05, 0.99, 0.2, 0.84],
    hot: {
      body: [0.09, 0.8, 0.27, 0.525],
      wallet: [[0.14, 0.545], [0.92, 0.53], [0.99, 0.76], [0.09, 0.8]],
      lcd: [[0.4355, 0.4108], [0.512, 0.409], [0.5133, 0.4271], [0.4373, 0.4298]],
      lid: { c: [0.442, 0.36], r: [0.115, 0.033] },
      knob: { c: [0.67, 0.33], r: 0.04 },
      walletAt: [0.54, 0.66],
      discs: [{ c: [0.345, 0.5976], r: [0.1288, 0.0404] }, { c: [0.345, 0.6944], r: [0.1472, 0.0502] }, { c: [0.6688, 0.5862], r: [0.1288, 0.0393] }, { c: [0.7148, 0.6779], r: [0.149, 0.0518] }],
      turn: 0,
    },
  },
};
