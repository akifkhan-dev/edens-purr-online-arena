// Ten-minute island days and five-minute weather windows use the server clock.
export const chapters=[
 ['The Silent Lighthouse','A lightkeeper left a lens on the west coast. Find its missing flame.',[-105,15,'Recover the lens'],[-118,22,'Light the beacon'],'The lens carries a warning. Who should see it?','Guide the fishing boats','Signal the forest scouts'],
 ['The Vanishing Villagers','Paw prints lead away from Willow. Look for a satchel, then ring the bell.',[-21,-43,'Read the letter'],[-37,-52,'Call the villagers'],'The villagers fled a rumbling beneath the island. Where should they shelter?','Build a harbour camp','Plant a hidden grove'],
 ['The Kingdom Beneath the Lake','A drowned queen left a shell beside the lake. Carry its song to the south shore.',[59,41,'Listen to the shell'],[73,71,'Answer the queen'],'The queen offers her last seed. What should grow?','A coral garden','A lily sanctuary'],
 ['Midnight’s Forgotten Past','Midnight buried a name beneath a star. Trace the silver trail to the west.',[-58,5,'Unearth the locket'],[-70,18,'Read the inscription'],'Midnight was once the keeper of the crossing. Return the locket to…','The sea archive','The forest shrine'],
 ['The Guardians of Eden','The two guardian clans ask for a promise. Carry their spark to the last arch.',[20,82,'Collect the spark'],[33,98,'Make a promise'],'Choose a guardian. The majority of your five choices shapes the northern shore.','Guard the tide','Guard the wild']
];
export const endings=['Harbour of Stars','The Evergrove'];
export function validLegend(s){
 return s===undefined||!!s&&Array.isArray(s.path)&&s.path.length<=5&&s.path.every(i=>i===0||i===1)&&
 [0,1].includes(s.step)&&(!s.step||s.path.length<5)&&typeof s.tracking==='boolean'&&
 Number.isSafeInteger(s.star)&&s.star>=-1&&Number.isInteger(s.pitch)&&s.pitch>=-3&&s.pitch<=3&&typeof s.voice==='boolean';
}
export function finishChapter(s,index,choice){
 if(index!==s.path.length||index>=5||s.step!==1||![0,1].includes(choice))return false;
 s.path.push(choice);s.step=0;s.tracking=index<4;return true;
}
export function phenomenon(ms,night,weather){
 const period=300000,round=Math.floor(ms/period),age=ms%period;
 // A weather phase can have a sky event without changing its weather.
 const name=weather==='Rainbow'?'After-rain rainbow':age>=110000?'':weather==='Rain'&&round%3===0?'Starstorm':
 night?['Northern lights','Meteor shower','Lunar eclipse','Shooting star'][Math.floor(round/2)%4]:
 ['Shooting star','Solar eclipse','Meteor shower','Shooting star'][Math.floor(round/2)%4];
 const chase=name==='Shooting star'||name==='Meteor shower';
 const [x,z]=[[24,-15],[-23,13],[47,9],[-15,39],[37,-43]][round%5];
 const drift=age/1000;
 return {round,name,chase,x:x+5*Math.sin(drift*.57),z:z+4*Math.cos(drift*.79),left:Math.ceil(((name&&weather!=='Rainbow'?110000:period)-age)/1000),age};
}
