import React from 'react';

export const DoodleWallpaper: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#EFEAE2]"
    >
      <svg
        className="h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
        width="100%"
        height="100%"
      >
        <defs>
          <pattern
            id="chat-doodle-pattern"
            width="360"
            height="360"
            patternUnits="userSpaceOnUse"
          >
            <g
              fill="none"
              stroke="#D8D0C4"
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.72"
            >
              {/* Smiley face */}
              <circle cx="38" cy="34" r="14" />
              <circle cx="33" cy="31" r="1.2" fill="#D8D0C4" />
              <circle cx="43" cy="31" r="1.2" fill="#D8D0C4" />
              <path d="M32 37c2 3 10 3 12 0" />

              {/* Bicycle */}
              <circle cx="105" cy="54" r="10" />
              <circle cx="139" cy="54" r="10" />
              <path d="M105 54l12-16h14l8 16M117 38l4 16h-16M114 34h7M130 33h6" />

              {/* Speech bubble Hi */}
              <path d="M188 24h26a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6h-15l-8 7v-7h-3a6 6 0 0 1-6-6V30a6 6 0 0 1 6-6z" />
              <path d="M196 33v8M204 33v8M196 37h8M209 34v7" />

              {/* Camera */}
              <rect x="260" y="28" width="30" height="22" rx="4" />
              <path d="M268 28l3-5h8l3 5" />
              <circle cx="275" cy="39" r="5.5" />
              <circle cx="284" cy="33" r="1" fill="#D8D0C4" />

              {/* Crescent & Stars */}
              <path d="M326 26a11 11 0 1 0 12 15 9 9 0 1 1-12-15z" />
              <path d="M342 22l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z" />

              {/* Guitar */}
              <g transform="translate(22 88) rotate(-25)">
                <path d="M12 0v22M7 22c-5 2-7 8-3 13 3 4 13 4 16 0 4-5 2-11-3-13z" />
                <circle cx="12" cy="30" r="3" />
              </g>

              {/* Heart hands / Heart */}
              <path d="M108 112c-5-7-16-6-18 2-2 9 10 17 18 22 8-5 20-13 18-22-2-8-13-9-18-2z" />

              {/* Octopus with sunglasses */}
              <g transform="translate(155 86)">
                <path d="M16 18c0-10 8-16 17-16s17 6 17 16c0 5-2 8-4 10 4 4 9 3 11 8M16 18c0 5 2 8 4 10-4 4-9 3-11 8M23 29c-2 6-1 12 3 15M33 30v15M43 29c2 6 1 12-3 15" />
                <rect x="22" y="13" width="9" height="6" rx="1.5" />
                <rect x="35" y="13" width="9" height="6" rx="1.5" />
                <path d="M31 15h4" />
              </g>

              {/* Android bot */}
              <g transform="translate(255 82)">
                <path d="M12 16a13 13 0 0 1 26 0z" />
                <path d="M17 6l-3-5M33 6l3-5" />
                <circle cx="20" cy="11" r="1.2" fill="#D8D0C4" />
                <circle cx="30" cy="11" r="1.2" fill="#D8D0C4" />
                <rect x="12" y="19" width="26" height="20" rx="3" />
                <rect x="6" y="19" width="4" height="14" rx="2" />
                <rect x="40" y="19" width="4" height="14" rx="2" />
              </g>

              {/* Paper plane */}
              <path d="M316 96l28-11-10 27-7-10-11-6zM344 85l-17 17" />

              {/* Coffee cup */}
              <g transform="translate(28 168)">
                <path d="M4 12h22v12a9 9 0 0 1-9 9h-4a9 9 0 0 1-9-9V12z" />
                <path d="M26 15h4a4 4 0 0 1 0 8h-4" />
                <path d="M10 4c0 3 3 3 3 6M18 4c0 3 3 3 3 6" />
              </g>

              {/* Submarine */}
              <g transform="translate(94 166)">
                <ellipse cx="26" cy="24" rx="20" ry="10" />
                <path d="M18 14v-6h12v6M24 8V3h6" />
                <circle cx="18" cy="24" r="3" />
                <circle cx="28" cy="24" r="3" />
                <path d="M46 21l6-3v12l-6-3" />
              </g>

              {/* Pizza slice */}
              <g transform="translate(182 166)">
                <path d="M4 6l26 9-18 22z" />
                <path d="M3 9c8-4 20-2 27 6" />
                <circle cx="14" cy="16" r="2.2" />
                <circle cx="18" cy="24" r="2" />
              </g>

              {/* Cupcake */}
              <g transform="translate(248 164)">
                <path d="M8 22h22l-3 14H11z" />
                <path d="M6 22c-2-6 3-11 9-10 2-4 8-4 10 0 6-1 11 4 9 10z" />
                <circle cx="19" cy="6" r="2.5" />
              </g>

              {/* Lightning & Music */}
              <path d="M324 166l-8 13h9l-6 13 15-16h-9z" />

              {/* Gamepad */}
              <g transform="translate(26 244)">
                <path d="M8 10h24a8 8 0 0 1 8 10l-2 10a5 5 0 0 1-9 2l-4-5H15l-4 5a5 5 0 0 1-9-2L0 20a8 8 0 0 1 8-10z" />
                <path d="M10 16v6M7 19h6" />
                <circle cx="29" cy="17" r="1.4" fill="#D8D0C4" />
                <circle cx="33" cy="21" r="1.4" fill="#D8D0C4" />
              </g>

              {/* Dino */}
              <g transform="translate(98 240)">
                <path d="M16 14c0-7 5-11 12-11h6v9h-5v8c4 3 4 11 0 15l2 8h-5l-2-6h-7l-2 6h-5l2-10c-5-2-9-7-9-13h6c2 4 5 5 7 4z" />
                <circle cx="29" cy="7" r="1.2" fill="#D8D0C4" />
              </g>

              {/* Digital Clock 09:28 */}
              <g transform="translate(166 248)">
                <rect x="0" y="6" width="38" height="20" rx="4" />
                <path d="M8 13h5v6H8zM17 14v1M17 18v1M22 13h4v3h-4v3h4M29 13h4v6h-4z" />
              </g>

              {/* Cat */}
              <g transform="translate(238 242)">
                <path d="M8 14l4-8 6 5h8l6-5 4 8v12c0 7-6 11-14 11s-14-4-14-11z" />
                <circle cx="17" cy="20" r="1.3" fill="#D8D0C4" />
                <circle cx="27" cy="20" r="1.3" fill="#D8D0C4" />
                <path d="M21 24l1 1.5 1-1.5" />
              </g>

              {/* Music note */}
              <g transform="translate(314 242)">
                <path d="M10 26V8l16-4v18" />
                <circle cx="6" cy="27" r="4" />
                <circle cx="22" cy="23" r="4" />
              </g>

              {/* Bottom scatter */}
              <path d="M46 312l14-6-4 14z" />
              <circle cx="118" cy="322" r="11" />
              <path d="M113 322h10M118 317v10" />
              <path d="M178 310h24v18h-24zM178 310l12 10 12-10" />
              <path d="M254 316c4-6 14-6 18 0s-4 15-9 18c-5-3-13-12-9-18z" />
              <circle cx="322" cy="320" r="9" />
              <path d="M322 308v4M322 328v4M310 320h4M330 320h4" />

              {/* Subtle micro dots */}
              <circle cx="76" cy="24" r="2" />
              <circle cx="154" cy="30" r="1.5" />
              <circle cx="238" cy="46" r="2" />
              <circle cx="76" cy="144" r="1.5" />
              <circle cx="226" cy="136" r="2" />
              <circle cx="316" cy="138" r="1.5" />
              <circle cx="152" cy="216" r="2" />
              <circle cx="294" cy="218" r="1.5" />
              <circle cx="80" cy="316" r="2" />
              <circle cx="224" cy="332" r="1.5" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#chat-doodle-pattern)" />
      </svg>
    </div>
  );
};
