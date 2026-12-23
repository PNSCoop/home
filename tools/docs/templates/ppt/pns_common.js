// 사람과세상 PPT 공통: 테마·색·아이콘
const React = require('react');
const RDS = require('react-dom/server');
const sharp = require('sharp');
const CI = '/home/claude/home/assets/ci/';

const THEME = {
  name: 'PNS 사람과세상',
  headFontFace: '맑은 고딕',
  bodyFontFace: '맑은 고딕',
  colors: {
    dk1: '222222', lt1: 'FFFFFF', dk2: '1F3A5C', lt2: 'F4F6F8',
    accent1: 'F8B62B', accent2: '90C31F', accent3: '1F3A5C', accent4: '595757', accent5: 'E9EEF4', accent6: 'FEF4DC',
    hlink: '2F6FD6', folHlink: '6B4FBB',
  },
};
const HEX = { orange: 'F8B62B', green: '90C31F', gray: '595757', navy: '1F3A5C', ink: '222222', mute: '6B7178', line: 'D5D9DE', tintN: 'E9EEF4', tintO: 'FEF4DC', tintG: 'EEF6DD', bg2: 'F4F6F8' };

async function icon(Comp, color = '#FFFFFF', px = 256) {
  const svg = RDS.renderToStaticMarkup(React.createElement(Comp, { color, size: px }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return 'image/png;base64,' + buf.toString('base64');
}

module.exports = { THEME, HEX, CI, icon };
