/**
 * Every building on University Way NE ("the Ave") and the corners around it.
 * Shops, their order and their positions come from OpenStreetMap; wall colours, signs and awnings from street photos taken 2023 to 2024.
 */
export type Dir = 'E' | 'W' | 'N' | 'S';
/** k: f board across the front, a lettering on an awning, l letters on the wall, n no name, x a blank wall, because src/game/front builds that shop in full (a place with a job). bl: a sign that sticks out. p: posters in the windows. */
export interface Shop { n: string; bg: string; fg: number; k?: 'f' | 'a' | 'l' | 'n' | 'x'; w?: number; g?: string; trim?: string; aw?: string; bl?: 1; p?: 1; font?: number }
export interface Spec { s?: string; c?: string; rc?: string; f?: number; corn?: string; x?: string; fr: Partial<Record<Dir, Shop[]>> }
/** Lettering colours. The order is the order of FG in materials.ts. */
export const WH = 1, BK = 2, YE = 3, RE = 4, GO = 5, TE = 6, PI = 7, PU = 8, GR = 9, BL = 10, OR = 11;
const S = (n: string, bg: string, fg = WH, o: Partial<Shop> = {}): Shop => ({ n, bg, fg, ...o });
const none = (g: string, w = 1): Shop => ({ n: '', bg: g, fg: WH, k: 'n', g, w });

/** A unit whose front is built in src/game/front. n: the job. */
const job = (n: string, g: string, w = 1): Shop => ({ n, bg: g, fg: WH, k: 'x', g, w });

export const AVE: Record<number, Spec> = {
  // ---- east side, north to south
  3864: { s: 'panel', c: '#6d7478', fr: { W: [S('Morsel', '#2c2a28'), S('Yi Fang Tea', '#efe6d2', BK, { g: '#8c6a4a' }), S('Cathy Bank', '#8c1d24', GO, { g: '#c9c2b4' })] } },
  2722: { s: 'store', c: '#8b5540', corn: '#d8cfba', fr: { W: [S('GoEBits', '#1d4f91'), S('Arepa Venezuelan Kitchen', '#e2b32c', BK)] } },
  2721: { s: 'house', c: '#d9c7a0', fr: { W: [S('Scorpio Cafe', '#231f20', RE), S("Mr Lu's Burgers & Seafood", '#b3202a')] } },
  2718: { s: 'brick', c: '#8d4f3c', corn: '#cfc2a8', fr: { W: [S('Valley of Roses', '#f0dde0', PI, { w: .6 }), job('space', '#6b3d30')] } },
  4180: { s: 'brick', c: '#5c4338', fr: { W: [S('Novabox Karaoke', '#15131c', PI, { bl: 1, g: '#2a2731' })] } },
  2715: { s: 'house', c: '#b9a488', fr: { W: [S('Lucky Vintage', '#3c6f6a', GO, { bl: 1 }), S("Rudy's Barber Shop", '#e9e4d8', RE)] } },
  2727: { s: 'brickmod', c: '#7a5646', corn: '#cdb193', fr: { W: [S('Hoardtea', '#d9272e', WH, { g: '#c9a988', bl: 1 }), S('CANUC', '#1f1f1f', WH, { g: '#c9a988' }), S('Post Etc', '#2257a0', WH, { g: '#c9a988' }), S('YGF Malatang', '#b3161d', YE, { g: '#c9a988' }), S('uBrokeItFixIt', '#1b75bb', WH, { g: '#c9a988' })] } },
  2729: { s: 'panel', c: '#a9653f', fr: { W: [none('#b7b2a8'), none('#b7b2a8'), S('Six-Twelve', '#f4f1ea', GR, { g: '#b7b2a8', aw: '#1b7a43' })] } },
  46: { s: 'store', c: '#b9a27d', corn: '#e1d3b4', fr: { W: [S('Amber Light', '#1b1718', RE, { bl: 1, font: 0 }), S('Late Night Vintage Mall', '#5a2a6b', YE)] } },
  47: { s: 'store', c: '#d8bd84', corn: '#e7d9b4', fr: { W: [S('Gargoyles', '#2a2522', WH, { g: '#e8e1cf', font: 1, bl: 1 }), S('Inner Visions', '#203f86', YE, { g: '#203f86', bl: 1 }), S('Luminati', '#101014', GO), S('HiFi LoFi Records', '#203f86', WH, { g: '#203f86' })] } },
  137: { s: 'store', c: '#7d8a86', corn: '#c9c7bd', fr: { W: [S('Lucky Dog', '#2c6b57', YE), S('Cloudz Vape & Glass', '#22262b', TE), S('Palmi Korean BBQ', '#8f1d20', WH, { g: '#33291f' })] } },
  136: { s: 'brick', c: '#7b4436', corn: '#d6cbb4', fr: { W: [none('#6e6258', .36), job('goose', '#5b4a40')] } },
  138: { s: 'store', c: '#b7b4aa', fr: { W: [S('Ancient Gate Coffee', '#3a2c22', GO, { aw: '#3a2c22' }), none('#8d8a80')] } },
  133: { s: 'panel', c: '#d9d6cf', fr: { W: [S('Korean Tofu House Express', '#b5361f', WH, { g: '#51463c' }), job('mascot', '#a8a399')] } },
  134: { s: 'ribbon', c: '#cda678', fr: { W: [S('Oasis', '#101114', BL, { g: '#3c3833', font: 5 }), S('KUOW', '#e8e6df', BK, { g: '#3c3833' })] } },
  130: { s: 'panel', c: '#8f8a80', fr: { W: [S('Just Burgers', '#d4371c', YE), job('line', '#6f6a62')] } },
  131: { s: 'stone', c: '#f1f0ea', f: 2, x: 'bank', corn: '#f4f3ee', fr: { W: [S('Panda Noodle Bar', '#2d6ca8', WH, { w: .75, g: '#24568a', aw: '#8fb9dc' }), none('#f1f0ea'), none('#f1f0ea')] } },
  122: { s: 'brick', c: '#c9aa7c', corn: '#e0cda4', fr: { W: [S('Golden Smoke House', '#17181a', GO, { g: '#2b2c2e', aw: '#2a3238' })], N: [none('#d3cab8'), S('Solo Noodle', '#b4211f', WH, { g: '#d3cab8' }), none('#d3cab8')] } },
  124: { s: 'store', c: '#c9c6bd', corn: '#e2dfd5', fr: { W: [none('#4b5560')] } },
  128: { s: 'brick', c: '#b27b5c', corn: '#ddd0b3', fr: { W: [S('Shanti Threading Salon', '#6a2c70'), none('#8a6a52')] } },
  126: { s: 'panel', c: '#a9adac', fr: { W: [S('EZ Copy & Print', '#f2c21b', BK), S('Chifa', '#a51c22')] } },
  125: { s: 'fins', c: '#d8c7ab', x: 'books', fr: { W: [] } },
  121: { s: 'store', c: '#26282a', fr: { W: [S("Shiga's Imports", '#17181a', WH, { g: '#17181a', font: 1 })] } },
  116: { s: 'brick', c: '#a5624a', corn: '#ddd2b8', fr: { W: [S('T-Junction Trading', '#f3efe6', BK, { g: '#2c2f33', bl: 1 })] } },
  2202: { s: 'concrete', c: '#eeece4', f: 1, x: 'post', corn: '#f4f2ec', fr: {} },
  3873: { s: 'brick', c: '#8a5442', corn: '#d8ccb2', fr: { W: [job('burger', '#463a34'), none('#5a4a40')] } },
  2201: { s: 'store', c: '#dcd8ce', fr: { W: [S("Chili's Deli & Mart", '#b3261e', YE, { aw: '#1f6d3a' })] } },
  3928: { s: 'store', c: '#7a5242', fr: { W: [S('Sultan Gyro Grill', '#173a6b', GO), S("Chili's South Indian", '#c8551c')] } },
  3916: { s: 'store', c: '#d3d0c7', x: 'hmart', corn: '#c6c2b8', fr: { W: [S('ASIAN FOODS • HOUSEWARE • COSMETICS • LIQUOR', '#2b63b5', WH, { k: 'a', g: '#5c5f61', font: 3 })] } },
  2207: { s: 'store', c: '#8b918c', corn: '#c5cac2', fr: { W: [S('Jai Thai', '#6b1f2a', GO, { g: '#55606a', w: .8 }), job('pizza', '#5d6468'), S('Bombay', '#c4511d', WH, { g: '#7b3a22', w: .8 })] } },
  2205: { s: 'brickold', c: '#6a4034', f: 3, corn: '#b9a98a', fr: { W: [S('BULLDOG NEWS', '#7c1526', WH, { k: 'a', g: '#4a3028', w: 1.35, font: 1 }), S('Professional Copy & Print', '#1f4d8f', WH, { g: '#4a3028' })], S: [none('#4a3028'), S('Magus Books', '#1f5c50', WH, { k: 'a', g: '#1f5c50', font: 1, w: 1.2 }), S('WE BUY BOOKS', '#1f5c50', WH, { k: 'a', g: '#1f5c50', font: 1 }), none('#4a3028')] } },
  3885: { s: 'store', c: '#d9d6cf', fr: { W: [S('Burger Hut', '#d22f27', YE, { aw: '#d22f27' })] } },
  3879: { s: 'house', c: '#8fa0a6', fr: { W: [S('Ronin Noodle', '#1a1a1c', RE, { g: '#3b2a22', bl: 1 })] } },
  2197: { s: 'blank', c: '#b9854f', x: 'chapel', fr: {} },
  3884: { s: 'store', c: '#2c2f31', x: 'solstice', fr: { W: [S('CAFE SOLSTICE', '#2c2f31', OR, { g: '#2c2f31' })] } },
  3883: { s: 'store', c: '#e6c94a', fr: { W: [S('BAR & GRILL', '#e6c94a', BK, { k: 'l', g: '#e6c94a', trim: '#5c2a20' }), S("Shultzy's", '#e6c94a', RE, { k: 'l', g: '#e6c94a', trim: '#5c2a20', bl: 1 })] } },
  2198: { s: 'brick', c: '#8d4f3c', fr: { W: [S('University Teriyaki & Bakery', '#efeae0', BK, { g: '#8d4f3c', trim: '#9a6a3c', bl: 1 })] } },
  108: { s: 'store', c: '#d0ab80', corn: '#e0bd92', fr: { W: [S('WELLS FORGOT', '#d0ab80', RE, { k: 'l', g: '#d0ab80', font: 1 })], S: [S('WELLS FORGOT', '#d0ab80', RE, { k: 'l', g: '#d0ab80', font: 1 }), none('#d0ab80')] } },
  2079: { s: 'store', c: '#e3cf98', f: 3, x: 'inn', fr: { W: [S('Basil Viet Kitchen', '#1f4a3a', WH, { g: '#1f4a3a', trim: '#7a2a22' })], S: [S('Basil Viet Kitchen', '#1f4a3a', WH, { g: '#1f4a3a', trim: '#7a2a22' }), S('COLLEGE INN', '#1f4a3a', GO, { g: '#1f4a3a', trim: '#7a2a22', bl: 1 }), S('College Inn Pub', '#1f4a3a', WH, { g: '#1f4a3a', trim: '#7a2a22' }), S('Café Happy', '#7a2a22', WH, { g: '#1f4a3a', trim: '#7a2a22' })] } },
  // ---- west side, north to south
  159: { s: 'store', c: '#a5624a', corn: '#d8ccb2', fr: { E: [none('#6f4a3c')] } },
  4302: { s: 'house', c: '#c2b280', fr: { E: [S('Joy Mini Mart', '#c32a2a', WH, { aw: '#20603a' })] } },
  4303: { s: 'brick', c: '#b27b5c', corn: '#d9cdb1', fr: { E: [S('Burritos California', '#1e7d4a', YE), none('#8d5f48', .6)] } },
  4304: { s: 'panel', c: '#d9d6cf', fr: { E: [job('dentist', '#d9d6cf'), none('#d9d6cf', .32)] } },
  4305: { s: 'panel', c: '#8a7f70', fr: { E: [S('Jewel of India', '#7a1f3a', GO, { g: '#a4572a' })] } },
  4306: { s: 'store', c: '#6e7c74', corn: '#c9c7bd', fr: { E: [S('Tweedy & Popp Hardware', '#f1e9d4', RE, { g: '#3f5a4c', font: 1 })] } },
  2720: { s: 'panel', c: '#9a8f80', fr: { E: [S('Top Hair Studio', '#1b1b1e'), S('Ding Tea', '#e8e2d2', RE), S('O Dessert', '#f3d9de', PI), S('Lines Up', '#22252a')] } },
  37: { s: 'store', c: '#b98a64', corn: '#d7c4a4', fr: { E: [S('Bank of Somewhere', '#1c3f82', WH, { g: '#8d8378' }), none('#8d8378'), job('parking', '#8d8378', .65)] } },
  146: { s: 'brick', c: '#8d4f3c', corn: '#dacfb6', fr: { E: [S("Costa's", '#1d4f8f', WH, { aw: '#1d4f8f', bl: 1 })] } },
  151: { s: 'brick', c: '#b27b5c', fr: { E: [S('Avole', '#2a2420', GO, { g: '#4a3a30' }), S('Bobalust', '#f0c6cf', BK)] } },
  143: { s: 'store', c: '#ebdfba', fr: { E: [S('Naan Stop', '#c9501e'), S('Pizza Twist', '#f7f3ec', RE, { p: 1, g: '#ebdfba', bl: 1 }), S('Taco Twist', '#f7f3ec', RE, { p: 1, g: '#ebdfba' })] } },
  144: { s: 'store', c: '#5f564e', fr: { E: [S("Al's Music & Games", '#20242c', YE), S('Red Pepper', '#b01c20', YE, { p: 1 })] } },
  139: { s: 'store', c: '#8b8c88', x: 'tudor', fr: { E: [S('Thai Tim', '#171310', GO, { g: '#2b211c', font: 1 }), S('Jasmine Falafel', '#2a6f3c', YE), S('Time Bistro', '#22262a', WH, { g: '#6a6f70' }), S('Master Bing', '#d8432a', WH, { g: '#c9c8c2', aw: '#1d1d1f', p: 1 })] } },
  145: { s: 'store', c: '#4a4c4e', fr: { E: [S('SINNERS PIZZA', '#3b3d3f', RE, { g: '#3b3d3f', bl: 1, font: 0 })] } },
  149: { s: 'store', c: '#b9b3a4', fr: { E: [S('Tea Monarchy', '#33473a', WH, { bl: 1 })] } },
  141: { s: 'store', c: '#dedbd2', fr: { E: [S("Taste of Xi'an", '#efece4', RE, { g: '#c9c6bd', bl: 1, p: 1 })] } },
  148: { s: 'panel', c: '#b9b4a8', fr: { E: [S('Dream Clinic', '#e8efe9', GR, { w: .7 }), S('University Smoke Shop', '#2a2d33', OR), S('Deep Roots Tattoo', '#16181b'), S('U:Don', '#f5f1e7', BK, { g: '#8a6a48' })] } },
  142: { s: 'brick', c: '#7d5142', corn: '#d9d0bd', fr: { E: [S("Don't Yell At Me", '#f5f5f2', BK, { g: '#e9e7e0', bl: 1 }), S('Chuan House', '#1a1a1c', RE, { p: 1 })] } },
  140: { s: 'stone', c: '#cbc3b1', f: 2, corn: '#ddd6c5', fr: { E: [S('HB Hair Salon', '#25282c', WH, { g: '#cbc3b1' }), S('Egg Street', '#f2c230', BK, { g: '#cbc3b1' }), S('Seattle Best Tea', '#b1304a', TE, { g: '#cbc3b1', p: 1, font: 1 }), S('CHASTE', '#1a5ea8', WH, { g: '#cbc3b1', font: 5 })], S: [S('TP Tea', '#d9b98a', WH, { g: '#b9b0a0' }), none('#cbc3b1'), S('CHASTE', '#1a5ea8', WH, { g: '#cbc3b1', font: 5 })] } },
  120: { s: 'store', c: '#c9bda4', corn: '#e0d7c2', fr: { E: [S("Raising Kale's", '#c8202c', WH, { g: '#e8e3d6', font: 1 })], N: [none('#e8e3d6'), none('#e8e3d6'), S("Raising Kale's", '#c8202c', WH, { g: '#e8e3d6', font: 1 })] } },
  114: { s: 'store', c: '#e4e0d4', corn: '#efece2', fr: { E: [S('MEE SUM PASTRY', '#17181a', WH, { g: '#e6dcc2' }), S('Pink Gorilla', '#8ad0e8', PI, { g: '#8ad0e8', font: 1, p: 1, bl: 1 }), S('Slow Love Vintage', '#262a30', PI, { g: '#2a2d31' })] } },
  123: { s: 'brick', c: '#d0b277', corn: '#e3cd98', fr: { E: [S('Just Poké', '#e9f2ef', TE, { g: '#cfb98c' }), S('Shawarma King', '#1d1d20', YE, { g: '#cfb98c', p: 1 })] } },
  112: { s: 'store', c: '#3a4a58', fr: { E: [S("Earl's on the Ave", '#14171a', WH, { g: '#24303a', bl: 1, font: 1 })] } },
  113: { s: 'store', c: '#efece2', x: 'varsity', fr: { E: [] } },
  111: { s: 'store', c: '#ddd9cd', corn: '#eae6da', fr: { E: [S('Davis Optical', '#2b62a6', WH, { g: '#2b62a6' })] } },
  115: { s: 'store', c: '#7a5546', corn: '#d8ccb2', fr: { E: [none('#4b3d36'), none('#4b3d36')] } },
  119: { s: 'brickmod', c: '#a9694a', corn: '#c8baa0', fr: { E: [none('#8a8378'), none('#8a8378'), S('North Dumplings & Noodles', '#2b2c2e', WH, { g: '#36383a', trim: '#b3261e', bl: 1 })] } },
  117: { s: 'store', c: '#6a4a3e', fr: { E: [S('Qing Shu', '#a4231f', YE, { bl: 1 }), S('Tight Cuts', '#1d1f22')] } },
  110: { s: 'store', c: '#db8365', corn: '#33302e', fr: { E: [S('University Psychic', '#5a2d82', WH, { w: .6 }), S('Nasai Teriyaki', '#f3eee2', RE, { p: 1, aw: '#b3261e' }), S('Four Corners Art & Frame', '#2b3d52'), S('Wooly Mammoth', '#6d4a2c', WH, { font: 1 }), S('sweet alchemy', '#1d1e20', WH, { g: '#db8365', aw: '#1d1e20', font: 1 })], S: [none('#8a7c6a'), S('T-Junction Trading', '#f3efe6', BK), S('sweet alchemy', '#1d1e20', WH, { g: '#db8365', font: 1 })] } },
  2203: { s: 'store', c: '#cfc7b8', fr: { E: [S('24 HR MARKET', '#c4232a', YE, { p: 1 }), S('Núodle Express', '#d6471f'), S('Bite and Bento', '#26282b')] } },
  2206: { s: 'store', c: '#f0c52e', fr: { E: [S("Sam's Smokes", '#1f2226', WH, { g: '#3a3d40', w: .6 }), S('Call A Chicken', '#f0c52e', BK, { k: 'l', g: '#f0c52e', trim: '#1c1c1e', p: 1 })] } },
  2208: { s: 'store', c: '#80776a', fr: { E: [S('Pho Shizzle', '#1c1d1f', YE, { g: '#3c3631' }), none('#6f675c', .6), S('GUACWARD', '#45200f', WH, { g: '#8b8f90', trim: '#3b3d3e' })] } },
  3875: { s: 'store', c: '#8d5a45', fr: { E: [S('Aitch Mart Grab & Go', '#f1f0ec', RE), S("BB's Teriyaki", '#e3b420', RE, { p: 1 }), S('Seattle Nail Studio', '#f3d6df', PU, { w: .7 }), S('Barbershop', '#22314d', WH, { w: .7 }), S("Finn MacCool's", '#123524', GO, { g: '#123524', font: 1, bl: 1 })] } },
  3874: { s: 'panel', c: '#6d7b86', fr: { E: [S('Poke Bay', '#1f8f9a'), S('Slumber', '#f2b733', BK)] } },
  3877: { s: 'store', c: '#4c4542', fr: { E: [S('Byrek & Baguette', '#4c4542', WH, { k: 'l', g: '#4c4542', bl: 1, font: 1 }), S('K Hair Salon', '#e8e4dc', BK)] } },
  3876: { s: 'house', c: '#cdb7d6', fr: { E: [S('Pho Than Brothers', '#1c1c1e', RE, { g: '#b9b4ac', p: 1 }), S('Ave Mart', '#d8b12b', RE, { p: 1 })] } },
  2204: { s: 'store', c: '#a98a68', fr: { E: [S('Café On The Ave', '#5a2a1c', YE, { g: '#8c3a24', aw: '#8c1f24', font: 1 })] } },
  2187: { s: 'store', c: '#a54a37', fr: { E: [none('#7c3a2c'), S('Sizzle & Crunch', '#e5e0d4', RE)] } },
  3882: { s: 'brick', c: '#b27b5c', corn: '#d9cdb1', fr: { E: [S('IJ Sushi Burrito', '#1d2024'), S('Boba Up', '#e8f1f4', BL)] } },
  3878: { s: 'brick', c: '#c0a083', corn: '#dccfb6', fr: { E: [S('Jasmine Gyro-Cery', '#1f6d3a', YE), S('Jasmine CharBurger', '#c22c22', YE)] } },
  3880: { s: 'store', c: '#cfc6b4', fr: { E: [S('Big Deal Brewery', '#203a2e', GO, { g: '#5a3a28', font: 1, bl: 1 })] } },
  107: { s: 'store', c: '#8d4f3c', fr: { E: [S('The BoB', '#24272b', OR), S('Yu Sushi & Katsu', '#a81d24')] } },
  106: { s: 'store', c: '#94604b', fr: { E: [none('#4b423c', .36), job('qa', '#5c5048')] } },
  105: { s: 'store', c: '#6a7076', fr: { E: [none('#53585c'), none('#53585c')] } },
  3871: { s: 'brickmod', c: '#8a5644', x: 'jones', rc: '#5f5d5a', fr: {} },
  // ---- Brooklyn Avenue and NE 45th Street
  118: { s: 'brick', c: '#dccb9f', f: 3, x: 'neptune', corn: '#e8dab4', fr: { N: [S('My Favorite Deli', '#f1ead8', RE, { g: '#8a3b2a', aw: '#8c1d22' }), none('#8a3b2a', 1.6), S('Edge of the Circle Books', '#2a2140', WH, { g: '#8a3b2a' }), S('Leon Coffee House', '#2b2622', GO, { g: '#8a3b2a' })], W: [S('Neptune Music Co.', '#e8e2cf', BK, { g: '#ddd3b8', aw: '#8c857a' }), none('#ddd3b8'), none('#ddd3b8')] } },
  4118: { s: 'panel', c: '#3d4145', f: 1, x: 'station', fr: {} },
  2241: { s: 'ribbonc', c: '#c9b899', x: 'graduate', fr: { N: [none('#1d2533'), S('Genghis Cohn', '#1d2533', PI, { g: '#1d2533' }), S('Poindexter', '#1d2533', WH, { g: '#1d2533', font: 1 })], E: [none('#1d2533'), none('#1d2533'), none('#1d2533')] } },
  2106: { s: 'precast', c: '#cdbc98', fr: {} },
  2200: { s: 'brick', c: '#7b4436', fr: { S: [S('Brooklyn Ave Dental', '#e6ebee', BL), S('The Ugly Mug', '#3a2a20', WH, { font: 1 })] } },
};

/** Every sign text once, in a fixed order both threads agree on, each with its typeface. */
export const AVE_TEXT: { n: string; f: number }[] = [];
const IDX = new Map<string, number>();
export const text = (n: string, f = -1) => { const k = n + '|' + f; let i = IDX.get(k); if (i === undefined) { i = AVE_TEXT.length; IDX.set(k, i); AVE_TEXT.push({ n, f }); } return i; };
for (const a of Object.values(AVE)) for (const l of Object.values(a.fr)) for (const s of l) if (s.n && s.k !== 'x') text(s.n, s.font);
/** Lettering on the landmark fronts. */
export const T = {
  varsity: text('VARSITY', 0), now1: text('NOW SHOWING', 3), now2: text('$5 STUDENT TUESDAYS', 3), now3: text('MIDNIGHT MOVIE SAT', 3), hmart: text('H MART', 5), asian: text('ASIAN SUPERMARKET', 3), ubook: text('University Book Store', 1),
  post: text('UNITED STATES POST OFFICE  SEATTLE WASHINGTON', 3), post2: text('UNIVERSITY STATION 98105', 3), chapel: text('Chapel on the Ave', 1), bank: text('UNIVERSITY STATE BANK', 1), jones: text('JONES PLAYHOUSE', 3), neptune: text('NEPTUNE', 5), live: text('LIVE TONIGHT  DOORS 7PM', 4),
  station: text('U District Station', 3), link: text('Link light rail', 3), grad: text('GRADUATE', 3),
};
