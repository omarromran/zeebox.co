const ICON_CONFIG={home:{seed:4721,count:40,pool:["tree","tree","tree","tree","snowflake","snowflake","candy-cane","candy-cane","candy-cane","candy-cane","gingerbread","gingerbread","ornament","ornament","star","star","ice","chocolate","santa-hat"],min:24,max:44},product:{seed:8127,count:18,pool:["tree","tree","candy-cane","candy-cane","ice","ice","snowflake","snowflake","santa-hat","santa-hat","chocolate","chocolate"],min:22,max:37},checkout:{seed:1943,count:11,pool:["tree","candy-cane","snowflake","snowflake","ice","ice","chocolate","santa-hat"],min:19,max:31}};
const pageType=document.body.dataset.page||"home";
const config=ICON_CONFIG[pageType]||ICON_CONFIG.home;
const random=(()=>{let seed=config.seed;return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};})();
const placements=[];
for(let index=0;index<config.count;index++){
  let x,y,attempts=0;
  do{x=3+random()*93;y=4+random()*90;attempts++;}while(attempts<30&&placements.some(item=>Math.abs(item.x-x)<6.5&&Math.abs(item.y-y)<7));
  placements.push({name:config.pool[Math.floor(random()*config.pool.length)],x,y,size:Math.round(config.min+random()*(config.max-config.min)),rotation:Math.round(-15+random()*30)});
}
const iconLayer=document.createElement("div");
iconLayer.className="seasonal-icons";
iconLayer.setAttribute("aria-hidden","true");
placements.forEach(({name,x,y,size,rotation},index)=>{const icon=document.createElementNS("http://www.w3.org/2000/svg","svg");icon.classList.add("seasonal-icon");icon.innerHTML=`<use href="assets/christmas-icons.svg#${name}"></use>`;icon.style.setProperty("--x",`${x}%`);icon.style.setProperty("--y",`${y}%`);icon.style.setProperty("--size",`${size}px`);icon.style.setProperty("--rotation",`${rotation}deg`);icon.style.setProperty("--delay",`${(index%5)*-.7}s`);iconLayer.appendChild(icon);});
document.body.appendChild(iconLayer);
