"use strict";
// Reproduce with python3 -B check_ballots.py --write
const voteTrees = [
  {
    "tree": [
      1,
      0,
      1
    ],
    "states": 51,
    "splits": 45,
    "leaves": 2,
    "wrong": [
      1,
      3,
      5,
      9,
      14,
      17,
      22,
      26,
      28,
      30
    ]
  },
  {
    "tree": [
      1,
      [
        2,
        0,
        [
          4,
          0,
          1
        ]
      ],
      [
        2,
        [
          4,
          0,
          1
        ],
        1
      ]
    ],
    "states": 111,
    "splits": 105,
    "leaves": 6,
    "wrong": [
      3,
      5,
      6,
      25,
      26,
      28
    ]
  },
  {
    "tree": [
      1,
      [
        2,
        [
          4,
          0,
          [
            8,
            0,
            [
              16,
              0,
              1
            ]
          ]
        ],
        [
          4,
          [
            8,
            0,
            [
              16,
              0,
              1
            ]
          ],
          [
            8,
            [
              16,
              0,
              1
            ],
            1
          ]
        ]
      ],
      [
        2,
        [
          4,
          [
            8,
            0,
            [
              16,
              0,
              1
            ]
          ],
          [
            8,
            [
              16,
              0,
              1
            ],
            1
          ]
        ],
        [
          4,
          [
            8,
            [
              16,
              0,
              1
            ],
            1
          ],
          1
        ]
      ]
    ],
    "states": 221,
    "splits": 315,
    "leaves": 20,
    "wrong": []
  },
  {
    "tree": [
      1,
      [
        2,
        [
          4,
          0,
          [
            8,
            0,
            [
              16,
              0,
              1
            ]
          ]
        ],
        [
          4,
          [
            8,
            0,
            [
              16,
              0,
              1
            ]
          ],
          [
            8,
            [
              16,
              0,
              1
            ],
            1
          ]
        ]
      ],
      [
        2,
        [
          4,
          [
            8,
            0,
            [
              16,
              0,
              1
            ]
          ],
          [
            8,
            [
              16,
              0,
              1
            ],
            1
          ]
        ],
        [
          4,
          [
            8,
            [
              16,
              0,
              1
            ],
            1
          ],
          1
        ]
      ]
    ],
    "states": 221,
    "splits": 315,
    "leaves": 20,
    "wrong": []
  }
];
if (typeof module !== "undefined") module.exports = voteTrees;
