// Small enamel illustrations shared by the hotbar, market and recipe book.
const path=(c,d)=>'<path fill="'+c+'" d="'+d+'"/>',circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const dark='#224d49',leaf='#65ac52',green='#258369',red='#ec593d',gold='#efaa2c',yellow='#ffdb72',cream='#fff9d8',blue='#58bbce',ink='#533b35',wood='#ab5936',light='#db8650'
const p=path,d=circle,svg=(s,cls='lifeIcon',vb='0 0 40 40')=>'<svg aria-hidden="true" viewBox="'+vb+'" class="'+cls+'">'+s+'</svg>'
const spark=(x,y,c=cream,R=5)=>'<path transform="translate('+x+' '+y+') scale('+R/6+')" d="M0 -7 Q1 -1 6 0 Q1 1 0 7 Q-1 1 -6 0 Q-1 -1 0 -7" fill="'+c+'"/>'
const greens=p(green,'M20 17Q20 2 35 4Q33 16 20 17M19 17Q4 17 5 5Q16 4 19 17')+p(leaf,'M19 16Q9 6 21 1Q28 8 19 16')
const petals=(x,y,r,col)=>Array.from({length:7},(_,i)=>'<ellipse transform="translate('+x+' '+y+') rotate('+i*51.43+')" cy="'+(-.55*r)+'" rx="'+(.355*r)+'" ry="'+(.54*r)+'" fill="'+col+'"/>').join('')+d(x,y,.424*r,yellow)
const egg=p('#ce874d','M19 3C8 3 -1 33 14 36S36 32 31 18Q26 3 19 3')+p('#ffe6ae','M19 3C8 3 1 33 17 33S33 3 19 3')+d(14,15,3.5,cream)
const image={
 post:p('#b74227','M4 10H36V34H4Z')+p(cream,'M6 10H34V31H6Z')+p('#f2c16a','M6 31L20 18L34 31Z')+p('#ffc660','M4 10L20 25L36 10Z')+p('#ffefa2','M4 9L20 22L36 9Z')+d(20,23,5,red)+spark(20,23,cream,3),
 crop0:greens+p('#e7c99e','M8 21Q8 35 24 38Q23 35 27 32Q38 22 28 16Z')+p(cream,'M8 21Q9 34 22 35Q21 32 25 30Q33 25 31 20Z')+p('#e84b60','M7 23Q5 12 20 13Q35 12 33 23Q28 28 22 24Q18 22 14 25Q10 27 7 23')+d(14,18,2.6,'#ffd3bc'),
 crop1:p('#b47b24','M6 37L28 5L10 38M15 28Q18 11 36 21Q25 29 15 28')+p(gold,'M20 21Q16 10 12 12Q6 23 17 27M24 16Q27 6 18 4Q13 11 24 16M24 15Q35 15 35 2Q23 1 24 15M18 23Q20 16 34 15Q29 25 18 23M12 31Q19 25 28 29Q22 36 12 31M10 31Q0 26 6 19Q14 21 10 31')+p(yellow,'M24 14Q24 3 34 3M18 23Q18 16 33 16M9 29L5 20'),
 crop2:d(19,23,14,'#c33729')+d(22,21,13,'#f65939')+d(13,20,9,'#ff7140')+p(green,'M20 13L8 11L16 8L13 3L20 7L24 2L24 8L33 9L26 13L30 17L20 14L14 17Z')+d(11,19,3,'#ffd598'),
 crop3:p(green,'M19 36V11H22V30Q25 22 37 25Q34 36 19 36Q8 37 4 26Q12 26 19 32')+petals(20,15,12.6,'#ef6397')+d(20,15,3.3,gold),
 crop4:greens+d(20,23,15,green)+d(19,21,13,'#2ebe99')+p('#90d864','M16 35Q0 19 19 9Q10 21 16 35M23 34Q35 20 21 8Q40 21 23 34')+spark(19,20,yellow,7)+spark(27,25,cream,3),
 egg,berry:greens+d(15,26,10,'#ac274b')+d(26,24,9,'#ed4262')+d(14,18,8,'#f96479')+d(11,16,2.4,cream)+d(25,20,2.25,'#ffc1bc'),
 herb:p(green,'M17 38Q19 18 36 5Q27 20 20 38M18 26Q4 22 6 12Q17 13 18 26M20 35Q21 20 38 21Q34 33 20 35')+p(leaf,'M23 19Q12 4 23 2Q30 10 23 19M17 35Q4 36 2 24Q14 24 17 35')+petals(31,11,6,cream),
 gem:p('#1e7794','M2 24L11 13L24 17L29 36L11 35Z')+p(blue,'M9 14L25 2L35 12L29 36L15 33Z')+p('#8debcd','M14 34L18 11L30 15L29 36')+p('#d4fffb','M18 11L25 2L30 15')+spark(10,20),
 coin:d(20,21,17,'#b06426')+d(20,19,17,gold)+d(20,19,14,yellow)+d(20,19,10,'#f3ad24')+spark(20,19,cream,9),
 heart:p('#c64046','M20 36Q0 21 3 12C6 2 15 3 20 10C27 1 37 5 37 14Q38 22 20 36')+p('#fb6a64','M19 31Q-3 15 8 7Q14 3 20 11Q27 1 34 10Q38 16 19 31')+d(11,12,3,'#ffa7a2'),
 yard:p('#f0bd71','M7 18H33V36H7Z')+p(wood,'M15 24H25V36H15Z')+p(red,'M2 20L20 4L38 20L33 24L20 13L7 24Z')+d(20,18,3,cream)+p(leaf,'M6 36Q0 32 1 29Q10 26 12 36M29 36Q28 26 38 26Q38 36 29 36'),
 bag:p(wood,'M11 10Q11 1 20 2Q29 1 29 10H25Q23 1 16 8V12M5 17H35L38 33H2Z')+p(light,'M6 14Q6 7 14 7H26Q34 7 34 14V32Q34 38 26 38H14Q6 38 6 32Z')+p('#f69b34','M5 12Q5 7 12 7H28Q35 7 35 13V20L21 23L5 20')+p(wood,'M10 24H30V35H10Z')+p(yellow,'M17 17H23V26H17Z')+d(20,21,1.5,ink),
 hen:p(wood,'M13 35L16 28H24L27 35')+p('#e2b674','M6 10Q11 13 20 18Q33 2 35 22Q33 35 17 33Q2 29 6 10')+d(26,16,10,'#ffefd2')+p('#fff5de','M3 10Q8 12 12 17L31 17Q32 31 16 31Q6 30 3 10')+d(28,15,1.9,ink)+p(gold,'M34 15L40 19L33 21')+p(red,'M19 9Q17 1 23 5Q27 -2 29 5Q36 2 33 9')+p(gold,'M11 19L24 21Q21 29 11 26'),
 bell:p(gold,'M5 29Q12 26 10 17Q10 10 17 8V3H23V8Q31 10 30 19Q29 25 35 29V32H5Z')+d(20,33,4,wood)+p(yellow,'M13 24V16Q15 10 20 11L18 25Z'),
 rest:p('#b8753d','M5 19L20 6L35 19V35H5Z')+p(cream,'M7 18L20 7L33 18V33H7Z')+p('#21857f','M1 18L20 2L39 18L36 22L20 9L4 22Z')+p('#9f5537','M12 34V22H21V34Z')+p(gold,'M24 20H30V27H24Z')+d(18,28,1,cream),
 hammock:d(21,19,16,'#edaa3d')+d(18,16,13,'#ffdc6a')+d(26,10,13,'#f5e7c9')+spark(28,10,gold,6)+spark(12,8,cream,4),
 shop:p(wood,'M5 14H35V36H5Z')+p('#ffe1a4','M9 18H31V26H9Z')+p(red,'M2 15L7 4H33L38 15V19Q35 23 30 19Q25 22 20 19Q15 22 10 19Q6 22 2 19Z')+p(cream,'M14 4L10 16V19Q15 22 20 19V4M26 4L28 19Q35 22 35 18L31 4Z'),
 rain:d(23,12,10,blue)+d(12,16,9,blue)+d(31,17,7,'#7cbbcd')+p('#1987af','M10 25Q3 35 11 35Q15 34 10 25M24 26Q16 37 23 37Q30 37 24 26M33 23Q27 31 32 31Q37 31 33 23'),
 seed:greens+p('#bf7449','M6 16H34L31 36H9Z')+p('#ffcf75','M4 15H36V21H4ZM13 24H27V33H13Z')+d(20,28,3,green),
 stove:p(ink,'M3 17H37V22H33Q33 35 26 35H14Q7 35 7 22H3Z')+p(aquaColor(),'M9 18H31Q31 32 25 32H15Q9 32 9 18')+p('#486573','M5 16Q8 9 17 9V6H23V9Q33 10 35 16Z')+spark(19,23,yellow,6)
}
function aquaColor(){return '#1a9897'}
image.field=image.crop0
const fishTints=['#83bacf','#ec7592','#438fc2','#ff9250','#9783c5','#e6b53d','#41b093','#e37860']
for(let [j,c] of fishTints.entries()) image['fish'+j]=p(c,'M9 22Q21 2 38 16Q30 35 10 26L2 34L2 16Z')+p('#ffdda0','M10 25Q26 29 37 16Q35 29 14 28Z')+p(c,'M15 15L14 7L24 11Z')+d(30,17,2.3,ink)+d(31,16,.86,cream)
image.fish=image.fish0
for(const [key,col] of [['honey','#f59d28'],['jam','#d64267']])image[key]=p(wood,'M8 19L11 12V5H29V12L32 19V31L27 36H13L8 31Z')+p(col,'M10 18H30V31L26 34H14L10 31Z')+p(cream,'M10 22H30V30H10Z')+d(20,26,3,col)+p(red,'M7 5H33V11H7Z')
for(let [name,c] of [['bun',gold],['soup',red],['tea',green],['pizza','#d76239'],['bento',dark]])image[name]=p('#278c91','M3 18H37Q36 34 26 34H14Q5 34 3 18')+p('#ffefc8','M3 20Q3 10 20 10T37 20Q34 26 20 26T3 20')+'<ellipse cx="20" cy="18.5" rx="14" ry="6" fill="'+c+'"/>'+d(16,17,4,cream)+d(15,17,2,gold)+d(25,19,2.6,leaf)+spark(28,8,gold,5)
export const art=k=>svg(image[k]||image.seed)
const coats=['#218c97','#d94770','#5069a6','#e55c36','#8651ae','#b8913b','#1c927e','#668778','#16966d']
export function portrait(id,joy=false){
  const c=coats[id],skin=['#d8976c','#ffd5a8','#fac497','#b77b5d','#ffcc9a'][id%5],hair=['#623c31','#452129','#8e7a72','#3c3244','#3c264a','#cd743a','#402d3d','#b5a590','#382336'][id]
  const hat=id===2||id===4?p(c,'M11 40L45 8L54 8L87 40Z')+d(50,11,7,cream)+p(cream,'M13 34H86V42H13Z'):p('#e9ac58','M18 39L27 20Q47 6 73 20L81 39Z')+p(c,'M24 28Q47 25 75 28L80 37H20Z')+p('#ffda88','M6 41Q10 27 50 32Q91 28 94 41Q54 46 6 41Z')
  return svg(d(50,50,50,c)+d(50,50,46,'#ffecbb')+p(hair,id%2?'M19 72Q9 23 50 23Q92 25 81 78Q70 85 46 80Q19 82 19 72':'M21 59Q11 23 53 22Q84 28 79 63Z')+p(c,'M16 100Q16 77 40 75H60Q84 77 84 100Z')+p('#ffc64a','M30 76L50 94L70 76')+d(24,56,6,skin)+d(76,56,6,skin)+d(50,53,26,skin)+p(hair,'M23 50L20 28H80L76 53L60 37L55 45L40 39Z')+(joy?p(ink,'M35 55Q40 43 45 55Q40 51 35 55M55 55Q60 43 65 55Q60 51 55 55'):d(40,54,3,ink)+d(60,54,3,ink))+d(32,61,3.4,'#e98066')+d(68,61,3.4,'#e98066')+p(ink,joy?'M42 63H58Q50 78 42 63':'M44 64Q50 68 56 64Q50 72 44 64')+([0,7].includes(id)?p(hair,'M50 61Q45 57 33 66Q41 69 50 64Q61 69 67 66Q56 57 50 61'):'')+hat+([1,5,8].includes(id)?petals(71,33,9,id===1?'#ff88ad':cream):spark(69,29,yellow,5)),'portrait','0 0 100 100')
}
