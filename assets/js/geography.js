(() => {
  const svg = d3.select('#map'), W = 1100, H = 620;
  const root = svg.append('g'), land = root.append('g');
  const projection = d3.geoNaturalEarth1(), path = d3.geoPath(projection);
  const tooltip = document.createElement('div'); tooltip.className = 'map-cursor-label'; document.body.appendChild(tooltip);
  const modeEl = document.querySelector('#mode'), questionEl = document.querySelector('#question'), scoreEl = document.querySelector('#score'), msgEl = document.querySelector('#message');
  const regionNames = {world:'World', africa:'Africa', asia:'Asia', europe:'Europe', northAmerica:'North America', southAmerica:'South America', oceania:'Oceania'};
  const continentAliases = {'North America':'northAmerica','South America':'southAmerica','Oceania':'oceania'};
  let all = [], active = [], asked = null, score = 0, tries = 0, completed = new Set(), currentMode = 'world';
  const nameOf = f => f.properties.ADMIN || f.properties.name || f.properties.NAME || 'Unknown country';
  const continentOf = f => { const c=f.properties.CONTINENT || f.properties.continent || ''; return continentAliases[c] || c.toLowerCase(); };
  function visibleFeatures(){ return currentMode==='world' ? all : all.filter(f=>continentOf(f)===currentMode); }
  function resetTransform(){ svg.transition().duration(450).call(zoom.transform, d3.zoomIdentity); }
  function fitRegion(){
    active = visibleFeatures();
    if(!active.length){ questionEl.textContent='No countries found for this region.'; return; }
    projection.fitExtent([[24,22],[W-24,H-22]], {type:'FeatureCollection',features:active});
    path = d3.geoPath(projection);
    land.selectAll('path').data(all, f=>f.id).join('path')
      .attr('d',path).attr('class','country')
      .classed('outside-region',f=>!active.includes(f))
      .classed('found',f=>completed.has(f.id))
      .on('pointermove',(event,f)=>{tooltip.textContent=nameOf(f);tooltip.style.left=(event.clientX+14)+'px';tooltip.style.top=(event.clientY+12)+'px';tooltip.style.opacity='1';})
      .on('pointerleave',()=>tooltip.style.opacity='0')
      .on('click',(event,f)=>pick(f));
    resetTransform();
  }
  function updateScore(){scoreEl.textContent=`Score ${score} / ${tries} · ${completed.size} found`;}
  function nextQuestion(){
    const remaining=active.filter(f=>!completed.has(f.id));
    if(!remaining.length){asked=null;questionEl.textContent=`Region complete! ${score} correct out of ${tries}.`;msgEl.textContent='Choose another region or restart to play again.';return;}
    asked=remaining[Math.floor(Math.random()*remaining.length)]; questionEl.textContent=`Find: ${nameOf(asked)}`;msgEl.textContent='Click the country on the map.'; updateScore();
  }
  function pick(f){if(!asked || !active.includes(f))return;tries++;
    if(f.id===asked.id){score++;completed.add(f.id);msgEl.textContent=`Correct — ${nameOf(f)}!`;land.selectAll('path').filter(d=>d.id===f.id).classed('found',true);updateScore();setTimeout(nextQuestion,550);}
    else{msgEl.textContent=`Not quite. That was ${nameOf(f)}.`;land.selectAll('path').filter(d=>d.id===f.id).classed('wrong-flash',true);setTimeout(()=>land.selectAll('.wrong-flash').classed('wrong-flash',false),600);updateScore();}
  }
  function start(){currentMode=modeEl.value;score=0;tries=0;completed.clear();fitRegion();nextQuestion();}
  const zoom=d3.zoom().scaleExtent([1,9]).extent([[0,0],[W,H]]).translateExtent([[0,0],[W,H]]).on('zoom',e=>root.attr('transform',e.transform));
  svg.attr('viewBox',`0 0 ${W} ${H}`).call(zoom).on('dblclick.zoom',null);
  document.querySelector('#start').textContent='Restart round';
  document.querySelector('#start').addEventListener('click',start);
  modeEl.addEventListener('change',start);
  document.querySelector('#resetZoom').textContent='Reset map view';
  document.querySelector('#resetZoom').addEventListener('click',resetTransform);
  d3.json('https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson')
    .then(data=>{all=data.features.filter(f=>f.geometry && (f.properties.ADMIN||f.properties.name));all.forEach((f,i)=>{f.id=f.properties.ISO_A3||f.properties.ADM0_A3||String(i);});start();})
    .catch(()=>{questionEl.textContent='Map data unavailable';msgEl.textContent='Could not load country boundaries. Check your connection and refresh.';});
})();
