// Type colors and symbols. The symbols are drawn for this app: the inside of a 24x24 SVG,
// solid shapes that take their color from the text color around them.
export const TC = {
  Normal: '#a3a08c',
  Fire: '#f0692c',
  Water: '#3486e8',
  Electric: '#f3c623',
  Grass: '#4faf47',
  Ice: '#74cfd6',
  Fighting: '#b93a35',
  Poison: '#9646ab',
  Ground: '#c99a4b',
  Flying: '#8fa6ea',
  Psychic: '#ec5486',
  Bug: '#93a51f',
  Rock: '#a68d45',
  Ghost: '#7462b8',
  Dragon: '#6a57ee',
  Dark: '#6b5c55',
  Steel: '#8b9bb0',
  Fairy: '#e58bc0',
};
const DARK_TYPES = ['Fighting', 'Poison', 'Ghost', 'Dragon', 'Dark'];
export const inkOn = (t) => (DARK_TYPES.includes(t) ? '#fff' : '#11131a');
export const IC = {
  Normal:
    "<ellipse cx='5' cy='11' rx='2.3' ry='3'/><ellipse cx='9.3' cy='6' rx='2.4' ry='3.2'/><ellipse cx='14.7' cy='6' rx='2.4' ry='3.2'/><ellipse cx='19' cy='11' rx='2.3' ry='3'/><path d='M12 11.5c3.5 0 6.3 3.7 6.3 6.5c0 2.3-1.7 3.3-3.3 3c-1.2-.2-1.9-.6-3-.6s-1.8.4-3 .6c-1.6.3-3.3-.7-3.3-3c0-2.8 2.8-6.5 6.3-6.5Z'/>",
  Fire: "<path fill-rule='evenodd' d='M12.5 1.5C13 5 17.5 7 17.5 12a5.5 5 0 0 1-11 0C6.5 9.8 7.6 8.4 8.7 7.3C9 8.7 9.5 9.4 10.3 9.8C10.2 7 10.8 4 12.5 1.5ZM12 11c-1 1-1.7 1.8-1.7 2.9a1.7 1.6 0 0 0 3.4 0C13.7 12.8 13 12 12 11Z'/><path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2.8' d='M4 21.5L20 18.5M4 18.5L20 21.5'/>",
  Water:
    "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='3' d='M2 6.5c2.5-3 4.5-3 6.7 0s4.4 3 6.6 0s4.2-3 6.7 0M2 12.5c2.5-3 4.5-3 6.7 0s4.4 3 6.6 0s4.2-3 6.7 0M2 18.5c2.5-3 4.5-3 6.7 0s4.4 3 6.6 0s4.2-3 6.7 0'/>",
  Electric:
    "<path fill-rule='evenodd' d='M3.5 5h14a2 2 0 0 1 2 2v2h1a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-1v2a2 2 0 0 1-2 2h-14a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2ZM11.8 7L6.5 12.8h3.3L9 17l5.5-6h-3.4Z'/>",
  Grass:
    "<path d='M11.5 13C11 7 7.5 4 1.8 4.2C1.8 10 5 13.3 11.5 13Z'/><path d='M12.8 10.5C13 5.5 16.5 2.5 22.2 2.5C22.4 8 19 11 12.8 10.5Z'/><path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2.6' d='M12 11V21.5M7 21.5H17'/>",
  Ice: "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2.6' d='M12 2V22M3.3 7L20.7 17M20.7 7L3.3 17M9 3.5L12 6.3L15 3.5M9 20.5L12 17.7L15 20.5M3 11L6.5 9L6 5M21 13L17.5 15L18 19M21 11L17.5 9L18 5M3 13L6.5 15L6 19'/>",
  Fighting:
    "<path fill-rule='evenodd' d='M8.5 2H14a6 6 0 0 1 6 6v3.5a5 5 0 0 1-2.5 4.3V17H7.5v-2.5L4 11.5a3 3 0 0 1 .5-4.7V6a4 4 0 0 1 4-4ZM6.8 8.6a1.3 1.3 0 0 0-.8 2.2L8 12.6H12.5a2 2 0 0 0 0-4Z'/><path d='M7.7 9.6h4.7a1 1 0 0 1 0 2H8.5L7 10.3Z'/><rect x='7.5' y='18.5' width='10' height='3.5' rx='1.2'/>",
  Poison:
    "<path fill-rule='evenodd' d='M8 1.8h8v2.7h-1.2V9l5.9 9.6a2.5 2.5 0 0 1-2.1 3.8H5.4a2.5 2.5 0 0 1-2.1-3.8L9.2 9V4.5H8ZM9.5 14.5a1.6 1.6 0 1 0 .01 0ZM14.3 16.7a1.3 1.3 0 1 0 .01 0ZM12.7 11a1 1 0 1 0 .01 0Z'/>",
  Ground:
    "<path d='M7 4.5H17L18.2 9H5.8Z'/><path d='M5.2 10.7H18.8L20.5 16.3H3.5Z'/><rect x='1.5' y='18' width='21' height='3' rx='1.2'/>",
  Flying:
    "<path d='M1.8 4C9 2.5 18 3.5 22.3 8.2C20.5 9 18.5 9.2 16.8 9C18.5 10 19.7 11.2 20.2 12.8C18.3 13.4 16.3 13.2 14.6 12.7C15.9 13.7 16.7 15 16.9 16.5C9 18.5 2.5 13 1.8 4Z'/><path d='M4 16.5C6 19 9 20.3 12.5 20.2C9.5 22 5.5 21 4 16.5Z'/>",
  Psychic:
    "<path fill-rule='evenodd' d='M12 1.8a8 8 0 0 1 5 14.2H7A8 8 0 0 1 12 1.8ZM11.5 4.3C8.7 4.5 6.8 6.4 6.5 9.2L8.4 9.4C8.7 7.5 9.8 6.4 11.7 6.2Z'/><path d='M6.5 17.7H17.5L20 22H4Z'/>",
  Bug: "<path d='M11.2 11C9 5 4.5 2.8 2.2 4.4C.8 7 3 12 10.8 12.6Z'/><path d='M10.8 13.4C6 13 3.6 15.4 4.4 18.4C6 21 10 19.5 11.2 15Z'/><g transform='matrix(-1 0 0 1 24 0)'><path d='M11.2 11C9 5 4.5 2.8 2.2 4.4C.8 7 3 12 10.8 12.6Z'/><path d='M10.8 13.4C6 13 3.6 15.4 4.4 18.4C6 21 10 19.5 11.2 15Z'/></g><path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.7' d='M11.5 8L9 2.5M12.5 8L15 2.5'/><rect x='10.9' y='7.5' width='2.2' height='13' rx='1.1'/>",
  Rock: "<path d='M8.5 3.5L14.5 2.5L18 7L16 11.3H7.5L5.5 7.5Z'/><path d='M4.5 13H10.5L11.5 17L9.5 21.5H3L1.5 17Z'/><path d='M13 13H19.5L22.5 17L21 21.5H12L13.5 17Z'/>",
  Ghost:
    "<path fill-rule='evenodd' d='M12 2a8 8 0 0 1 8 8V21.5L17.3 19.3L14.7 21.5L12 19.3L9.3 21.5L6.7 19.3L4 21.5V10A8 8 0 0 1 12 2ZM9 8.2a1.7 2 0 1 0 .01 0ZM15 8.2a1.7 2 0 1 0 .01 0Z'/>",
  Dragon:
    "<path d='M3 2.5C8 4 9 11 5 21.5C5 15 4.5 8 1.5 4.5Z'/><path d='M10.5 1.5C16 3.5 16.8 11.5 12.2 22.5C12.5 15.5 12 7.5 8.7 3.7Z'/><path d='M18.5 2.5C23.5 4.5 24 11 19.5 21.5C20 15 19.5 8 16.8 4.5Z'/>",
  Dark: "<path d='M10.5 2.5A9.8 9.8 0 1 0 21.5 15A8.2 8.2 0 0 1 10.5 2.5Z'/><path d='M18.00 2.5L18.92 5.58L22.00 6.5L18.92 7.42L18.00 10.5L17.08 7.42L14.00 6.5L17.08 5.58Z'/>",
  Steel:
    "<path fill-rule='evenodd' d='M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14ZM12 9a3 3 0 1 1 0 6a3 3 0 1 1 0-6Z'/><rect x='10' y='1.5' width='4' height='6' rx='1' transform='rotate(0 12 12)'/><rect x='10' y='1.5' width='4' height='6' rx='1' transform='rotate(45 12 12)'/><rect x='10' y='1.5' width='4' height='6' rx='1' transform='rotate(90 12 12)'/><rect x='10' y='1.5' width='4' height='6' rx='1' transform='rotate(135 12 12)'/><rect x='10' y='1.5' width='4' height='6' rx='1' transform='rotate(180 12 12)'/><rect x='10' y='1.5' width='4' height='6' rx='1' transform='rotate(225 12 12)'/><rect x='10' y='1.5' width='4' height='6' rx='1' transform='rotate(270 12 12)'/><rect x='10' y='1.5' width='4' height='6' rx='1' transform='rotate(315 12 12)'/>",
  Fairy:
    "<path d='M14.5 1.2L16.5 5.95L21.63 6.38L17.73 9.75L18.91 14.77L14.5 12.1L10.09 14.77L11.27 9.75L7.37 6.38L12.5 5.95Z' stroke='currentColor' stroke-width='1' stroke-linejoin='round'/><path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='3' d='M9.5 14.5L3 21.5'/><path d='M4.5 3.2L5.07 5.43L7.3 6.00L5.07 6.57L4.5 8.8L3.93 6.57L1.7 6.00L3.93 5.43Z'/><path d='M19.00 16.9L19.57 18.93L21.6 19.5L19.57 20.07L19.00 22.1L18.43 20.07L16.4 19.5L18.43 18.93Z'/>",
};
