/** A small home, cut open. Five things in it are wrong, and each one is a real item on the checklist. */
const wall = "#f4f6ef", line = "#1b2a2f", slab = "#8d9a94", wood = "#b88a56", shade = "#d3dbd0";
export function Cutaway() {
  return (
    <svg viewBox="0 0 720 640" role="img" aria-label="A small house cut open. In the bedroom, the window is cracked and only two screw holes are left where the smoke alarm was. The stair rail has come off its top bracket. In the kitchen, an outlet cover is broken. In the basement, the water heater's pipe stops too high.">
      {/* Ground, then the shell */}
      <path d="M0 470h720v170H0z" fill="#b9ad92" /><path d="M0 470h720v10H0z" fill="#7f8f62" />
      <path d="M60 612h600v14H60z" fill={slab} />
      <path d="M612 70h34v73l-34-14z" fill="#a4694f" />
      <path d="M360 22 36 158l9 18L360 44l315 132 9-18z" fill={line} />
      <path d="M360 44 72 165v7h576v-7z" fill="#c9b48f" /><path d="M360 60v104M240 112v52M480 112v52M150 150h420" stroke="#a98f63" strokeWidth="5" />
      <path d="M66 170h588v446H66z" fill={slab} />
      {/* Rooms */}
      <path d="M80 176h318v136H80z" fill="#dfe8ec" /><path d="M410 176h230v136H410z" fill={wall} />
      <path d="M80 326h318v140H80z" fill="#f3ead6" /><path d="M410 312h230v154H410z" fill={wall} />
      <path d="M80 480h560v132H80z" fill="#c4c8bf" /><path d="M80 520h560M80 566h560M150 480v40M290 480v40M430 480v40M570 480v40M220 520v46M360 520v46M500 520v46M150 566v46M290 566v46M430 566v46M570 566v46" stroke="#b2b7ac" strokeWidth="2" />
      <path d="M80 306h318v6H80zM80 460h560v6H80z" fill={wood} />
      {/* Bedroom: cracked window, bed, two holes where an alarm was */}
      <path d="M108 194h88v84h-88z" fill="#fff" stroke={line} strokeWidth="3" /><path d="M115 201h74v32h-74zM115 239h74v32h-74z" fill="#a9cfe0" /><path d="M134 271l14-15-7-8 17-9M148 256l20 6 9 9M141 248l-15-3" fill="none" stroke="#fff" strokeWidth="2.500" /><path d="M134 271l14-15-7-8 17-9" fill="none" stroke={line} strokeWidth="1.200" />
      <path d="M102 188h9v96h-9zM193 188h9v96h-9z" fill="#c26a4e" />
      <path d="M232 266h132v26H232z" fill="#fff" /><path d="M262 262h102v22H262z" fill="#6f93b3" /><path d="M234 254h28q6 0 6 8v8h-34z" fill="#fff" stroke={shade} strokeWidth="2" /><path d="M224 236h9v70h-9zM364 262h8v44h-8zM232 290h134v8H232z" fill={wood} />
      <ellipse cx="312" cy="178" rx="19" ry="5" fill="#eef1e8" stroke="#8b968f" strokeWidth="2" strokeDasharray="4 3" /><ellipse cx="304" cy="178" rx="2.500" ry="1.800" fill={line} /><ellipse cx="320" cy="178" rx="2.500" ry="1.800" fill={line} />
      {/* Stairs with a rail that has let go at the top */}
      <path d="M430 466v-22h28v-22h28v-22h28v-22h28v-22h28v-22h28v-22h42v154z" fill="#d9c39c" /><path d="M430 444h28v-22h28v-22h28v-22h28v-22h28v-22h28v-22h42" fill="none" stroke={wood} strokeWidth="5" />
      <path d="M441 444v-50M497 400v-50M553 356v-46" stroke={line} strokeWidth="4" /><path d="M434 396 566 288" stroke="#7b4f2c" strokeWidth="9" strokeLinecap="round" /><path d="M604 246v26M597 249h14M597 269h14" stroke={line} strokeWidth="4" /><path d="M576 280l8 9M584 268l10 4" stroke={line} strokeWidth="2.500" />
      <path d="M452 196h54v66h-54z" fill="#fff" stroke={wood} strokeWidth="4" /><path d="M458 250l16-22 10 12 8-9 8 19z" fill="#8fae94" />
      {/* Kitchen: the outlet is drawn large, so its broken corner shows */}
      <path d="M92 340h92v44H92z" fill="#6d8f86" /><path d="M138 340v44" stroke="#f3ead6" strokeWidth="3" />
      <path d="M92 416h220v7H92z" fill={line} /><path d="M97 423h210v37H97z" fill="#6d8f86" /><path d="M167 423v37M237 423v37" stroke="#f3ead6" strokeWidth="3" />
      <path d="M264 416v-22q0-9 9-9t9 9v4" fill="none" stroke="#6f7a72" strokeWidth="5" /><path d="M330 356h58v104h-58z" fill="#fff" stroke={shade} strokeWidth="3" /><path d="M330 392h58M338 370v14M338 400v24" stroke="#8b968f" strokeWidth="3" />
      <g transform="translate(206 346)"><path d="M3 0h32a3 3 0 0 1 3 3v45l-8 3-4 9H3a3 3 0 0 1-3-3V3a3 3 0 0 1 3-3z" fill="#fff" stroke={line} strokeWidth="2" /><path d="M26 60l4-9 8-3v9a3 3 0 0 1-3 3z" fill={line} /><path d="M29 57l5-5" stroke="#e0a03a" strokeWidth="2.500" /><path d="M12 12v8M25 12v8M12 38v8M25 38v8" stroke={line} strokeWidth="3.500" /><circle cx="18.500" cy="25" r="2.500" fill={line} /><circle cx="18.500" cy="51" r="2.500" fill={line} /></g>
      {/* Basement: the thin pipe should end near the floor */}
      <path d="M196 480v26M222 480v26" stroke="#a4694f" strokeWidth="6" /><rect x="180" y="502" width="60" height="104" rx="10" fill="#fff" stroke={line} strokeWidth="3" /><path d="M180 526h60M180 584h60" stroke={shade} strokeWidth="3" /><path d="M200 590h20v10h-20z" fill={line} /><path d="M240 516h20v28" fill="none" stroke="#a4694f" strokeWidth="6" /><path d="M260 552v4M260 562v4M260 572v4" stroke="#1a64a8" strokeWidth="3" />
      <rect x="452" y="540" width="62" height="70" rx="5" fill="#fff" stroke={line} strokeWidth="3" /><circle cx="483" cy="580" r="19" fill="#a9cfe0" stroke={line} strokeWidth="3" /><path d="M460 550h20" stroke={line} strokeWidth="3" /><path d="M560 490h52v24h-52z" fill="#a9cfe0" stroke="#fff" strokeWidth="4" />
    </svg>
  );
}
