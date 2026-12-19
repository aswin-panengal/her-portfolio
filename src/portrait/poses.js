export const PORTRAIT_SIZE = 1254;
export const tugPose = "tug-pout";

// Each sheet is a 3 by 2 contact sheet registered to the original face crop.
export const atlasSize = [3, 2];

// Each pose is [tile index, [a, b, c, d, x, y, red, green, blue]]. Tile indices
// are zero-based and row-major. Keep indices stable when dropping a pose.
const atlasGroups = {
  gaze: {
    forward: [0, [1.0286, 0.0044, -0.044, 1.0389, 17.4, -0.2, -8.3, -6.0, -0.1]],
  },
  reactions: {
    winkl: [0, [1.0069, -0.0049, -0.0006, 1.0119, -1.2, 3.2, -8.0, -4.0, -3.0]],
    winkr: [1, [1.0019, -0.0035, -0.0014, 1.0102, 0.3, 3.1, -5.8, -2.6, -2.0]],
    kiss: [3, [1.0088, 0.0019, 0.0005, 1.0107, -1.8, 2.5, -7.6, -2.0, -1.5]],
  },
  moods: {
    angry: [0, [0.9809, 0.0056, -0.0248, 1.0031, 9.6, 2.8, -6.0, 2.8, 5.9]],
    puff: [3, [0.9891, -0.0005, -0.0157, 0.9987, 5.9, 6.0, -11.0, -5.8, -1.7]],
    laugh: [4, [0.9762, -0.008, -0.0215, 0.9909, 8.4, 10.1, -9.0, 2.0, 4.0]],
  },
  actions: {
    scared: [4, [1.0154, -0.0306, -0.034, 0.9748, 6.8, 10.1, -10.3, -2.8, -1.4]],
    scrunch: [5, [0.9977, -0.0418, -0.0421, 0.9698, 10.9, 13.3, -6.0, 0.0, 2.1]],
  },
  accents: {
    hearts: [2, [0.9959, 0.0015, -0.0055, 0.9789, 3.2, 7.2, -11.0, -6.5, -1.0]],
  },
};

export const atlasNames = Object.keys(atlasGroups);
export const atlasFrames = Object.fromEntries(
  Object.entries(atlasGroups).flatMap(([sheet, poses]) =>
    Object.entries(poses).map(([pose, [index, transform]]) => [pose, [sheet, index, transform]]),
  ),
);
