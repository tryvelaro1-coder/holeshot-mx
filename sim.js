/* Track building, deformable terrain and bike physics. No rendering in this file. */
/* a page kept from before an update doesn't fit these files: fetch it again, once */
if(typeof document!='undefined'){const q=location.search,n=/[?&]new=\d+/;if(!document.getElementById('tre')){if(!n.test(q))location.replace(location.pathname+(q?q+'&':'?')+'new='+Date.now())}else if(n.test(q))history.replaceState(null,'',location.pathname+q.replace(n,'').replace(/^&/,'?'))}
const {sin,cos,PI,abs,min,max,sqrt,floor,round,hypot,atan2,exp,sign}=Math,TAU=PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>a-TAU*round(a/TAU);
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const rng=s=>()=>{s=s*16807%2147483647;return s/2147483647};

/* ---------- Tracks. pts is a closed loop in metres. at lists the jumps by distance from the start line ---------- */
/* every landing ramp is as long and steep as the speeds riders arrive at need, so slow and fast laps both land on a down slope */
/* Jump kinds: T tabletop [up,top,down,height], D double [up,gap,down,height], P triple [up,gap,down,height], W whoops [count,height,spacing], R roller [length,height] */
const TRACKS=[
{id:'cedar',bio:'green',name:'Cedar Creek',note:'Rolling hills, big tabletops and two creek crossings',w:4.6,nx:700,nz:540,soft:.15,hills:1.7,seed:5,trees:520,night:false,
 dirt:[0x8a5a36,0x6b4227],off:[0x5f7a34,0x7c8a45],sky:[0x3f86cf,0xcfe4f2],sun:0xfff0d6,
 startAt:[-94.9,108.5],pts:[[-103.1,71.7],[-108,78.6],[-110,85.3],[-109.9,92.2],[-107.6,98.8],[-103.3,104.3],[-98,108.1],[-90.9,110.3],[-79.4,110.7],[-61.4,110.4],[-42.9,110.1],[-24.9,109.8],[-7,109.5],[11.5,109.2],[29.5,108.9],[48,108.6],[66,108.3],[84,108],[98.5,107.4],[107.7,105],[115,100.8],[120.9,94.7],[125.1,87.3],[127.1,79.1],[126.9,70.6],[124.4,62.5],[120.1,55.8],[113.7,50.2],[106.5,46.7],[98.2,45.2],[86.2,46],[68.4,48.2],[50,50.5],[37.6,51.5],[30.2,50.2],[24.1,46.9],[19.2,41.9],[15.7,34.8],[11.9,20.3],[8.1,4.7],[7.5,-4.2],[9.2,-10.5],[12.9,-16.4],[18.4,-20.7],[26.8,-23.8],[43.3,-27.8],[60.9,-32],[75.4,-35.7],[83.5,-39.5],[89.3,-45],[94,-52.6],[99.3,-65.6],[101.2,-74.4],[100.7,-82.3],[97.9,-89.8],[93.1,-96.2],[86.7,-100.9],[79.2,-103.7],[70.3,-104.3],[54.3,-103.1],[36.4,-101.6],[18,-100.1],[1,-98.6],[-8.2,-96.5],[-14.7,-92.9],[-20.2,-87.1],[-26.1,-76.6],[-33.9,-61],[-39.2,-53.1],[-44.7,-48.9],[-51.3,-46.7],[-57.8,-46.9],[-65.8,-49.7],[-77.8,-55.8],[-86,-57.9],[-94,-57.6],[-101.1,-55.1],[-108,-50.2],[-117.5,-40],[-127.5,-28.2],[-131.9,-20.4],[-133.7,-12.6],[-133.3,-4.6],[-130.8,2.9],[-126,9.9],[-116.4,18.6],[-102.9,29.9],[-95.2,37.6],[-92,43.8],[-90.9,50.7],[-92,57.1],[-95.6,63.6]],
 at:[[40,'T',15.4,18.3,18.5,3.2],[114,'D',11.9,15,19.6,1.55],[294,'Q',4,.75,12],[452,'R',24,.9],[600,'W',10,.32,4.6],[880,'R',26,1.05]],
 soil:[[538,16,'M'],[694,24,'M']],hl:[[-11.3,-27.1,33.9,10.8,92.7,-41.8],[-74.6,-52,30.5,8],[-169.5,45.2,38.4,7],[67.8,15.8,22.6,3]],water:{y:-1.4,deep:.42,bank:.75,to:[[176.3,-58.8,108.5,-74.6,2.2],[108.5,-74.6,42.9,-67.8,2.2],[42.9,-67.8,-27.1,-71.2,2.4],[-27.1,-71.2,-70.1,-104,2.2],[-70.1,-104,-180.8,-117.5,2.4]]}},
{id:'dune',bio:'desert',name:'Rust Valley',note:'Fast desert sweepers, deep sand and a rock arch',w:5.2,nx:680,nz:480,soft:.7,sandy:1,hills:1.8,seed:12,trees:90,night:false,
 dirt:[0xb0683a,0x8c4a28],off:[0xc08552,0xa66c3f],sky:[0x4a90c4,0xf2d9b6],sun:0xffe2b0,
 startAt:[-96,94],pts:[[-141.7,60.2],[-140.5,69.1],[-137,77.4],[-131.8,84.1],[-124.6,89.5],[-116.3,92.9],[-106.4,94.2],[-89.4,94.4],[-71.4,94.5],[-52.9,94.6],[-34.9,94.8],[-16.4,94.9],[1.6,95],[20.1,95.1],[38.1,95.3],[56.6,95.4],[74.5,95.5],[92,95.6],[103.5,94.5],[112.9,91.2],[120.9,86.1],[127.9,79],[132.9,70.4],[135.7,61.3],[136.4,50.9],[135.4,34.4],[133.8,21],[130.4,11.1],[125.2,2.6],[118.1,-4.4],[109.7,-9.7],[100.2,-13],[86.4,-15],[68.5,-16.9],[56.2,-19],[48.5,-22.5],[42.4,-27.6],[37.6,-34.6],[34.2,-44.6],[30.3,-61.1],[26.7,-73.6],[22,-81.8],[16,-87.8],[8.3,-92.4],[-.4,-94.7],[-12.3,-95.1],[-30.3,-94.7],[-48.3,-94.3],[-66.8,-93.8],[-84.8,-93.4],[-102.3,-92.9],[-113.1,-91.3],[-121,-88],[-128,-82.5],[-133.4,-75.3],[-136.6,-67.5],[-137.8,-58.1],[-136.8,-48.1],[-133.9,-40.7],[-129.1,-34.3],[-122.7,-29.6],[-115.2,-27],[-106.7,-26.5],[-91.9,-28.3],[-74,-30.8],[-62.6,-31.5],[-54.3,-29.8],[-47.2,-26.1],[-41.1,-20.2],[-37.1,-13.3],[-34.6,-4.2],[-33.9,6.8],[-35.5,15.1],[-39.1,22.2],[-44.3,27.6],[-51.2,31.6],[-59.4,33.5],[-71.4,33.4],[-89.4,32.3],[-106.8,31.2],[-117.8,31.7],[-125.4,34.1],[-132,38.5],[-137.5,45],[-140.6,52.3]],
 at:[[44,'T',15,22,20,3.11],[120,'D',14,15.5,18.9,2.46],[254,'R',28,1.15],[344,'R',26,1],[500,'T',16.4,17.6,20,3.3],[566,'R',24,.9],[698,'Q',3,1.05,9],[836,'W',10,.41,5.4]],
 soil:[[196,56,'S'],[602,88,'S'],[834,52,'S']],hl:[[70,-30,30,9,20,-50],[-58,-28,26,9.5],[-96,100,40,3]],mesa:[[84,40,23,15],[-14,-126,22,13,-112,-124],[-26,-65,11,9,-90,-61],[-172,-30,14,16,-172,60]]},
{id:'dome',bio:'dome',name:'Harbor Dome',note:'Indoor supercross: whoops, a triple, tight bowls',w:4,nx:364,nz:264,soft:.1,hills:0,seed:3,trees:0,night:true,
 dirt:[0x86583a,0x5f3b27],off:[0x4e3324,0x5a3b29],sky:[0x05070f,0x161b30],sun:0xdfe8ff,
 startAt:[-46,50],pts:[[-73,36.4],[-71,43.1],[-66,47.8],[-59.3,49.7],[-45.8,50],[-27.3,50],[-9.3,50],[9.1,50],[27.1,50],[45.1,50],[57.6,49.5],[64.1,46.9],[68.3,41.5],[69,35.1],[66,28.9],[60.2,25.2],[52.3,24.1],[35.8,24],[17.3,24],[-.7,24],[-18.7,24],[-28.1,23],[-33.7,19.8],[-36.9,13.7],[-36.1,6.8],[-31.6,1.6],[-25.1,-.6],[-13.1,-1],[4.9,-1],[22.9,-1],[41.4,-1],[55.9,-1.2],[63.1,-3.3],[67.6,-7.8],[69.1,-14.5],[66.5,-20.9],[60.7,-24.8],[53.4,-25.9],[36.9,-26],[18.9,-26],[6.9,-26.6],[.4,-29],[-6.6,-34.6],[-17,-44.7],[-23.4,-48.5],[-30.8,-49.9],[-46.3,-50],[-60.3,-49.7],[-67.4,-47.5],[-72,-43],[-74.3,-36.5],[-74.1,-26],[-72.7,-8.5],[-72.3,6],[-73,23.9]],
 at:[[24,'T',12.2,12.2,17.5,1.78],[149,'Q',6,.75,11],[270,'P',5.6,14.8,14,1.1],[387,'W',7,.42,5.4],[480,'R',20,.85],[538,'T',15.1,9,16.7,2.52]]},
{id:'palm',bio:'beach',name:'Palm Bay',note:'Beach sand, flowing esses beside the ocean',w:5.2,nx:610,nz:440,gp:.96,soft:1,sandy:1,hills:1,seed:21,trees:95,night:false,
 startAt:[-91.1,80],pts:[[-121.8,45.6],[-122.3,55.1],[-120.6,62.3],[-116.7,69.3],[-110.9,74.8],[-103.8,78.4],[-94.5,80.2],[-78,81.4],[-60.1,82.5],[-42.1,83.6],[-23.7,84.8],[-5.7,85.9],[11.3,86.8],[24.8,86.2],[40.6,83.7],[58.3,80.8],[76.6,77.7],[94.3,74.8],[106,72],[113.5,68.1],[119.3,62.6],[123.6,55.3],[125.6,47.6],[125.4,38.1],[123.2,28.9],[119.8,22.8],[114.6,18.1],[108.3,15.3],[101.3,14.6],[92,16.4],[78.5,20.2],[70.1,20.7],[62.8,18.8],[55.1,14.3],[43.3,5],[35.3,0],[28.1,-1.9],[21.1,-1.6],[13.6,1.2],[4.2,7.8],[-6.3,15.4],[-13.8,18.3],[-20.7,18.7],[-28.5,16.8],[-39.5,11],[-50.5,4.1],[-56.1,-1.6],[-59.3,-8.3],[-60.4,-15.2],[-59.3,-23.1],[-56.1,-30.4],[-51.4,-35.6],[-45.4,-39],[-38.5,-40.3],[-27,-39.5],[-9.2,-37.3],[8.7,-35.1],[26.6,-32.9],[39,-32.4],[52.9,-34.1],[71.2,-37],[89,-39.9],[104.7,-42.6],[113.2,-45.5],[119.3,-49.9],[123.4,-55.5],[125.8,-62.6],[125.9,-69.6],[123.9,-76.2],[119.8,-81.9],[114.7,-85.8],[108.1,-88.2],[99.1,-88.5],[82.7,-86.9],[64.3,-84.9],[46.4,-83],[28.5,-81.1],[10.6,-79.2],[-3.4,-78.6],[-19.8,-79.5],[-37.8,-80.8],[-55.7,-82.1],[-74.2,-83.5],[-91.2,-84.6],[-100.6,-84],[-107.6,-81.4],[-113.9,-76.5],[-118.2,-70.4],[-120.5,-63.3],[-120.8,-55.3],[-118.2,-42.1],[-114.3,-24.5],[-111.7,-10.2],[-111.7,.8],[-114,13.5],[-118.3,30.5]],
 at:[[44,'T',15.9,16.8,18.4,3.09],[114,'R',27,1],[142,'R',27,1],[327,'R',18,.7],[514,'W',11,.41,5],[640,'R',14,.6],[796,'T',11.6,17.3,17.2,2.55],[868,'D',8.4,15.2,19.7,1.1],[974,'Q',4,.75,10]],
 soil:[[500,70,'S'],[1040,62,'S']],hl:[[57.7,-100.4,21.4,8.5,61.4,-20.5],[-61.4,-65.1,22.3,6],[-3.7,-5.6,20.5,4]],shore:[85.6,113.5,-4]},
{id:'frost',bio:'snow',name:'Frost Peak',note:'Icy mountain track with long climbs',w:4.8,nx:610,nz:510,gp:.93,soft:.4,hills:1.6,seed:33,trees:420,night:false,
 startAt:[-84.5,104.6],pts:[[-125.8,85.7],[-123.6,93.3],[-119.5,99],[-113.8,103],[-107.1,104.9],[-95.1,105.4],[-76.6,105.2],[-58.6,105.1],[-40.6,105],[-22.6,104.8],[-4.1,104.7],[13.9,104.5],[31.9,104.4],[50.4,104.3],[68.3,104.1],[86.3,104],[101.3,103.5],[109.6,101.5],[116,97.7],[121.4,91.9],[124.7,85.2],[126.4,76.4],[126.1,66.9],[123.8,59.8],[119.5,53.7],[113.6,49.2],[106.6,46.6],[97.1,46],[80.7,46.8],[62.7,47.8],[49.2,48.1],[41.4,46.3],[35.5,42.7],[30.9,37.4],[28.2,31],[27.4,23.6],[28.8,16.2],[32,10],[36.9,5.1],[43.6,1.8],[52.9,.1],[69.9,-1.3],[88.3,-2.7],[104.3,-4.1],[112.9,-6.4],[118.8,-10.1],[123.2,-15.5],[125.8,-22],[126.4,-29.4],[124.9,-36.7],[121.6,-42.9],[116.5,-47.7],[110.2,-50.7],[102.4,-51.9],[87.9,-51.1],[70.4,-49.8],[60,-50.2],[53.4,-52.5],[47.8,-56.6],[43.7,-62.3],[40.4,-71.7],[36.7,-85.2],[32.8,-92.7],[27.6,-98],[21.4,-101.3],[13.1,-102.9],[-.9,-102.8],[-18.9,-102.3],[-37.4,-101.8],[-55.4,-101.3],[-73.4,-100.9],[-88.3,-100.2],[-97.1,-98],[-103.9,-94],[-109.4,-88.2],[-113.1,-81.1],[-115,-71.8],[-115.6,-59.4],[-114.2,-51],[-110.7,-44.4],[-105.5,-39.1],[-97.6,-34.8],[-82.2,-28.8],[-65.4,-22.3],[-55.5,-17.6],[-50,-12.5],[-46.8,-6.9],[-45.1,.4],[-45.7,10.3],[-48.1,23.1],[-51.4,30.3],[-56.2,35.4],[-62.3,38.8],[-71.5,41],[-88.4,43.1],[-104.7,45.2],[-113.4,47.6],[-119.6,51.8],[-123.9,57.2],[-126.3,63.8],[-126.9,72.7]],
 at:[[44,'T',14.1,21.3,20,2.91],[116,'R',28,.95],[148,'R',26,.9],[275,'Q',4,.75,11],[398,'T',15.1,8.5,16.8,2.45],[527,'R',26,1],[652,'T',11.9,14.6,18.6,2.62],[831,'D',13.5,8,17.4,2.06],[952,'R',28,1.15]],
 slope:[112,-122,25],hl:[[-19.2,-57.6,28.8,6]]},
{id:'iron',bio:'quarry',name:'Iron Quarry',note:'Hard and fast, with the biggest jumps',w:5.4,nx:690,nz:490,gp:1.03,soft:.05,hills:1.2,seed:44,trees:70,night:false,
 startAt:[-96,-95],pts:[[-140.7,-65.4],[-138.8,-74.2],[-134.9,-81.2],[-129.2,-86.8],[-122.2,-90.5],[-113.9,-92.3],[-98.9,-92.8],[-80.4,-93.1],[-62.4,-93.4],[-44.4,-93.8],[-25.9,-94.1],[-7.9,-94.5],[10.1,-94.8],[28.6,-95.1],[46.6,-95.5],[64.6,-95.8],[83.1,-96.2],[98.6,-96.2],[107.9,-94.6],[116.1,-91],[123.1,-85.3],[128.4,-78],[131.6,-69.7],[132.5,-61.7],[131,-53.4],[127.6,-46.2],[122.3,-40.2],[115.2,-35.6],[107.6,-33.2],[97.1,-32.8],[80.2,-33.9],[67.2,-34.2],[59.9,-32.5],[53.5,-28.7],[48.5,-23.1],[44.9,-15.4],[43.1,-6.1],[43.6,1.8],[46.2,8.8],[51.1,15.2],[57.1,19.6],[64.6,22.2],[73.6,22.8],[90,21.6],[105.5,20.6],[114.4,21.8],[121.7,25],[127.5,29.7],[131.9,36.4],[134.3,44],[134.8,54.4],[133.4,64.3],[130.2,71.6],[125,77.7],[118.8,81.8],[110.7,84.3],[98.2,85.2],[79.7,85.9],[61.8,86.5],[43.8,87.1],[29.8,87.1],[20,85],[11.5,80.8],[2.5,73.7],[-9.4,63],[-17.3,57.8],[-25,55.5],[-33.4,55.3],[-41.2,57.4],[-48.4,61.7],[-55,68.5],[-63.8,80],[-70.7,86.5],[-77.9,90.1],[-85.7,91.5],[-96.7,90.7],[-113,88.2],[-122.6,85.4],[-129.3,81.1],[-134.1,75.4],[-137.2,68.6],[-138.4,60.2],[-137.2,47.8],[-134.8,37.1],[-131.1,30.6],[-126,25.8],[-119.3,22.5],[-108.1,20.2],[-90.3,17.6],[-79.5,15.1],[-73,11.5],[-68.7,6.7],[-65.6,-.1],[-64.3,-9.5],[-64.8,-19],[-67.2,-25.5],[-71.6,-30.9],[-77.1,-34.4],[-84.3,-36.3],[-95.8,-36.3],[-113.3,-35.5],[-123.2,-36],[-129.8,-38.5],[-135.2,-42.8],[-138.9,-48.7],[-140.8,-56]],
 at:[[44,'T',13,26.9,20,2.79],[122,'D',11.5,16.5,20,1.53],[295,'R',26,1],[418,'R',28,1.1],[549,'T',9,16.9,16.5,2.39],[882,'R',28,.9],[992,'R',26,1.05]],
 step:3,soil:[[690,64,'S']],hl:[[74,30,60,-13],[-98,46,32,10],[-20,-60,30,4]],water:{y:-13.2,deep:1.2,bank:.6,to:[[96,54,78,56,9]]}},
/* the street circuit. rl is the racing line: how far from the middle of the road, in tenths of a metre, evenly spaced round the lap. run is extra room outside a corner: [distance from the start, length, side, metres] */
{id:'city',street:true,bio:'city',spot:[1440,1,1.45],hs:560,name:'Downtown',note:'Street circuit: long straights, city walls, the bay',w:7,nx:1741,nz:1161,soft:0,hills:0,seed:61,trees:120,night:false,
 startAt:[-150,232],pts:[[321.9,231.3],[335.7,227.1],[344.7,219.4],[350.2,207.7],[352,189.8],[352,163.3],[350.3,143.9],[344.7,130.1],[334.9,119.5],[322.1,112.8],[304.9,110.2],[278.9,110],[253.9,109.7],[237.2,106.8],[224.7,99.6],[215.9,88.8],[211.1,74.7],[210,53.7],[209.9,27.2],[208.2,5.8],[202.6,-11.7],[193.2,-27],[179.5,-40.2],[160,-53.2],[139.4,-66.5],[125.8,-78.9],[116.9,-93.4],[112.3,-109.7],[112.3,-128.1],[116.1,-151.3],[116.8,-170.3],[112.9,-186.7],[103.8,-203.4],[89.8,-221.6],[75.8,-235.1],[59.8,-244.3],[41.5,-249.4],[18.2,-251.8],[-8.7,-253.8],[-36.2,-255.8],[-63.1,-257.8],[-89,-259.3],[-113.5,-259.1],[-137.9,-257.1],[-162.1,-253.2],[-188.1,-247.9],[-215,-242.3],[-241.5,-236.9],[-268.4,-231.3],[-294.8,-225.8],[-320.3,-220.4],[-336.1,-214.5],[-345.3,-206.2],[-350.5,-194.3],[-352,-175.9],[-352,-148.9],[-351.7,-123.4],[-348.7,-108.3],[-342,-98.5],[-331.7,-92.5],[-315.9,-90.1],[-290.4,-90],[-262.9,-90],[-235.9,-90],[-208.4,-90],[-185,-89.4],[-169,-85.4],[-156,-77.1],[-146.7,-65.4],[-141.4,-50.4],[-140.9,-34],[-145,-18.6],[-153.3,-6.2],[-165.6,3.2],[-181.2,8.4],[-204,10.8],[-230.4,12.9],[-252.7,16.3],[-273.2,22.6],[-292.5,32],[-310.5,44.6],[-326,59.4],[-339.5,76.8],[-348.7,93.9],[-353.1,111.8],[-354,134.3],[-354,161.3],[-353.8,187.3],[-351.1,204],[-344.1,216.7],[-333.5,225.7],[-319.5,230.7],[-299,232],[-272,232],[-244.5,232],[-217.5,232],[-190.5,232],[-163,232],[-136.1,232],[-108.6,232],[-81.6,232],[-54.6,232],[-27.1,232],[-0.1,232],[27.4,232],[54.4,232],[81.9,232],[108.9,232],[135.9,232],[163.4,232],[190.4,232],[217.9,232],[244.9,232],[271.9,232],[299.4,232]],
 rl:[-33,-45,-53,-57,-58,-57,-52,-44,-33,-23,-14,-8,-5,-7,-12,-20,-30,-39,-47,-52,-56,-58,-58,-58,-57,-53,-47,-39,-30,-21,-13,-6,1,8,16,25,34,43,50,55,58,59,59,58,55,50,43,33,23,12,2,-8,-16,-24,-32,-39,-46,-51,-55,-57,-58,-58,-58,-58,-56,-53,-48,-41,-33,-23,-14,-4,7,17,27,37,45,51,55,58,59,59,58,55,51,45,35,24,10,-4,-18,-31,-41,-49,-55,-58,-58,-58,-56,-53,-50,-48,-47,-49,-52,-55,-57,-58,-58,-56,-52,-47,-39,-29,-18,-6,6,17,26,34,41,47,51,54,57,58,59,58,57,55,53,50,46,42,38,34,30,28,25,24,22,22,22,23,24,26,29,32,35,39,42,45,48,50,52,54,55,56,57,58,58,59,59,58,57,56,54,51,46,41,34,25,14,2,-12,-27,-39,-49,-54,-55,-52,-45,-34,-21,-8,3,11,16,17,16,11,3,-9,-22,-35,-46,-54,-58,-58,-56,-50,-41,-29,-18,-8,0,6,10,12,12,12,11,9,7,4,2,1,0,1,2,6,11,18,26,35,44,50,54,57,58,59,59,59,59,58,58,58,58,58,58,59,59,59,58,57,54,49,41,31,20,8,-3,-12,-21,-29,-36,-42,-48,-52,-55,-57,-58,-58,-58,-58,-58,-58,-58,-57,-57,-56,-55,-55,-54,-52,-51,-50,-49,-49,-48,-47,-45,-41,-35,-26,-16,-5,6,15,22,26,28,27,24,18,9,-3,-16,-29,-40,-49,-55,-58,-58,-57,-54,-47,-38,-26,-12,2,14,25,33,40,46,50,54,56,57,58,58,59,59,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,58,59,59,58,58,57,56,53,50,45,39,31,21,10,-4,-18],
 run:[[430,170,1,9],[1330,150,1,8],[1465,120,1,6],[2290,130,1,5]],at:[]}];
const CELL=.5;
let T=null,LAT=null,SS=null,HG=null,NX=0,NZ=0,X0=0,Z0=0,MASK=null,RUT=null,WAT=null;

function noise2(x,z,s){return sin(x*.021+s)*cos(z*.027-s*1.3)+.5*sin(x*.047+z*.031+s*2.1)+.3*cos(z*.071-x*.04+s)+.12*sin(x*.13+s)*sin(z*.15)}
/* the lie of the land: gentle noise, then the hills, ridges and hollows drawn for each track, then water.
   hl: [x,z,radius,height] is a round hill, [x,z,radius,height,x2,z2] a long ridge. a minus height digs a hollow.
   mesa: the same, but with cliffs for sides. slope: [from z, to z, height] tips the whole country, like the side of a mountain
   water: {y: level, to: [[x,z,x2,z2,half width,depth]...]}. everything fades out before the edge of the map */
const segD=(x,z,a,b,c,d)=>{const u=c-a,v=d-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1);return hypot(x-a-u*t,z-b-v*t)};
const wetD=(x,z)=>{let m=1e9;for(const[a,b,c,d,w]of T.water.to)m=min(m,segD(x,z,a,b,c,d)-w);return m};
function natural(x,z){let h=T.hills*noise2(x,z,T.seed);if(T.slope)h+=T.slope[2]*smooth(T.slope[0],T.slope[1],z);const e=smooth(0,30,min(NX*CELL/2-abs(x),NZ*CELL/2-abs(z)));
 if(e&&T.hl){let q=0;for(const[a,b,r,k,c,d]of T.hl){const D=c==null?hypot(x-a,z-b):segD(x,z,a,b,c,d);if(D<r*2.6)q+=k*exp(-(D/r)*(D/r))}
  if(T.step){const f=q/T.step,i=floor(f);q=T.step*(i+smooth(.3,.7,f-i))}h+=q*e}
 if(e&&T.mesa){let q=0;for(const[a,b,r,k,c,d]of T.mesa){const D=c==null?hypot(x-a,z-b):segD(x,z,a,b,c,d);if(D<r+9){const j=D+2.2*noise2(x*5,z*5,a)+.9*noise2(x*15,z*15,b),t=1-smooth(r-1,r+5,j);q=max(q,k*(t+.045*(1-smooth(0,r,j)))*(1+.05*noise2(x*4,z*4,3)))}}h+=q*e}
 if(T.shore&&z>T.shore[0])h=lerp(h,T.shore[2],smooth(T.shore[0],T.shore[1],z));
 if(e&&T.water?.to){const D=max(0,wetD(x,z));if(D<46)h=lerp(h,T.water.y+T.water.bank,exp(-(D/17)*(D/17))*e)}
 return h}

function buildTrack(def){
 T=def;NX=def.nx;NZ=def.nz;X0=-(NX-1)*CELL/2;Z0=-(NZ-1)*CELL/2;
 // closed centripetal-ish spline, resampled every quarter metre
 const P=def.pts,n=P.length,raw=[];
 for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],d=P[(i+2)%n];for(let k=0;k<60;k++){const t=k/60,q=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3);raw.push([q(0),q(1)])}}
 let L=0;const cum=[0];for(let i=0;i<raw.length;i++){const a=raw[i],b=raw[(i+1)%raw.length];L+=hypot(b[0]-a[0],b[1]-a[1]);cum.push(L)}
 const M=round(L*4),ds=L/M,cx=new Float32Array(M),cz=new Float32Array(M);
 for(let i=0,j=0;i<M;i++){const s=i*ds;while(cum[j+1]<s)j++;const t=(s-cum[j])/(cum[j+1]-cum[j]),a=raw[j],b=raw[(j+1)%raw.length];cx[i]=lerp(a[0],b[0],t);cz[i]=lerp(a[1],b[1],t)}
 const at=i=>((i%M)+M)%M,dx=new Float32Array(M),dz=new Float32Array(M),kk=new Float32Array(M);
 for(let i=0;i<M;i++){const a=at(i-4),b=at(i+4),x=cx[b]-cx[a],z=cz[b]-cz[a],l=hypot(x,z);dx[i]=x/l;dz[i]=z/l}
 for(let i=0;i<M;i++){const a=at(i-8),b=at(i+8);kk[i]=(dx[a]*dz[b]-dz[a]*dx[b])/(16*ds)} // positive bends towards +right
 const sm=(A,r,times)=>{for(let q=0;q<times;q++){const B=A.slice();let s=0;for(let i=-r;i<=r;i++)s+=B[at(i)];for(let i=0;i<M;i++){A[i]=s/(2*r+1);s+=B[at(i+r+1)]-B[at(i-r)]}}};
 sm(kk,10,2);
 const near=(x,z)=>{let b=0,d=1e9;for(let i=0;i<M;i++){const q=(cx[i]-x)**2+(cz[i]-z)**2;if(q<d){d=q;b=i}}return b};def.start=near(...def.startAt);
 if(def.street)return road(def,{M,L,ds,cx,cz,dx,dz,kk},sm);
 // elevation follows the land, smoothed
 const ey=new Float32Array(M);for(let i=0;i<M;i++)ey[i]=natural(cx[i],cz[i]);sm(ey,def.follow||40,2);
 // down into the creek and out again, gently: ankle deep, all the way across
 if(def.water?.to&&def.ford!==0){for(let i=0;i<M;i++){const D=wetD(cx[i],cz[i]);if(D<34)ey[i]=lerp(def.water.y-.15,ey[i],smooth(1,34,D))}sm(ey,9,2)}
 // built up stretches: [from, length, height, ramp in, ramp out]
 for(const[s,len,h,a=14,b=14]of def.up||[]){const m=round(len/ds);for(let i=0;i<=m;i++){const u=i*ds;ey[at(def.start+round(s/ds)+i)]+=h*smooth(0,a,u)*(1-smooth(len-b,len,u))}}sm(ey,8,1);
 // stretches of other ground: S deep sand, M wet mud. both fade in and out
 const sand=new Float32Array(M),mud=new Float32Array(M);for(const[s,len,k]of def.soil||[]){const m=round(len/ds),A=k=='S'?sand:mud;for(let i=0;i<=m;i++)A[at(def.start+round(s/ds)+i)]=smooth(0,5,min(i*ds,len-i*ds))}
 // corners lean inwards across their whole width, like a bowl, and ease in and out
 const tilt=new Float32Array(M);for(let i=0;i<M;i++)tilt[i]=sign(kk[i])*smooth(.01,.036,abs(kk[i]))*(def.bank??.2);
 // off-camber: the ground falls away to the outside
 for(const[s,len,q]of def.camber||[])for(let i=0;i<len/ds;i++)tilt[at(def.start+round(s/ds)+i)]*=q;sm(tilt,22,2);
 // how much of a wall each bend has built up on the outside
 const wall=new Float32Array(M);for(let i=0;i<M;i++)wall[i]=smooth(.018,.05,abs(kk[i]));for(const[s,len,q]of def.camber||[])for(let i=0;i<len/ds;i++)wall[at(def.start+round(s/ds)+i)]*=max(0,q);sm(wall,16,2);
 // the creek bed is level from side to side
 if(def.water?.to&&def.ford!==0)for(let i=0;i<M;i++){const D=wetD(cx[i],cz[i]);if(D<16){const q=smooth(3.5,16,D);tilt[i]*=q;wall[i]*=q}}
 const jy=new Float32Array(M),features=[];
 const put=(st,len,f)=>{const m=round(len/ds);for(let i=0;i<=m;i++){const k=at(st+i);jy[k]=max(jy[k],f(i*ds))}};
 const up=u=>u<.55?u*u*1.254:1.3793*(u-.275),dn=u=>{u=clamp(u,0,1);return u<.2?1-3.448*u*u:u<.65?1-1.3793*(u-.1):1.97*(1-u)**2},hill=u=>(1-cos(TAU*u))/2;
 const shape=(p,len,j)=>{features.push({s:at(p)*ds,d:((at(p)-def.start+M)%M)*ds,len,k:j[0],a:j[1]});
   if(j[0]=='T'||j[0]=='D'){const [,a,b,c,h]=j;put(p,len,s=>s<a?h*up(s/a):s<a+b?h*(j[0]=='D'?1-.5*hill((s-a)/b):1):h*dn((s-a-b)/c))}
   if(j[0]=='W')put(p,len,s=>j[2]*hill(s/(j[3]||3.6))**.8);
   if(j[0]=='Q')put(p,len,s=>j[2]*(1-.3*abs(1-2*s/len))*hill(s/j[3])**.85);
   if(j[0]=='R')put(p,len,s=>j[2]*hill(s/len));
   if(j[0]=='P'){const [,a,g,c,h]=j;put(p,len,s=>s<a?h*up(s/a):s<a+g*2?h*(1-.5*hill((s-a)/g)):h*dn((s-a-g*2)/c))}};
 const size=j=>j[0]=='T'||j[0]=='D'?j[1]+j[2]+j[3]:j[0]=='W'||j[0]=='Q'?j[1]*(j[3]||3.6):j[0]=='R'?j[1]:j[1]+j[2]*2+j[3];
 for(const[s,...j]of def.at)shape(at(def.start+round(s/ds)),size(j),j);
 sm(jy,2,1);
 const chop=new Float32Array(M);for(let i=0;i<M;i++){const c=q=>abs(kk[at(i+round(q/ds))]);chop[i]=(1-smooth(.02,.05,c(0)))*max(smooth(.03,.06,c(11)),.7*smooth(.03,.06,c(-9)))*(jy[i]>.05?.3:1)}sm(chop,14,1);
 // carve into the height grid
 HG=new Float32Array(NX*NZ);MASK=new Float32Array(NX*NZ);RUT=new Float32Array(NX*NZ);LAT=new Float32Array(NX*NZ);SS=new Float32Array(NX*NZ);
 const D2=new Float32Array(NX*NZ).fill(1e9),IX=new Int32Array(NX*NZ).fill(-1),R=20;
 for(let i=0;i<M;i+=2){const gx=(cx[i]-X0)/CELL,gz=(cz[i]-Z0)/CELL,r=R/CELL;for(let a=max(0,floor(gz-r));a<=min(NZ-1,gz+r);a++)for(let b=max(0,floor(gx-r));b<=min(NX-1,gx+r);b++){const d=(b-gx)**2+(a-gz)**2,k=a*NX+b;if(d<D2[k]){D2[k]=d;IX[k]=i}}}
 const rand=rng(def.seed*31+7);
 for(let a=0;a<NZ;a++)for(let b=0;b<NX;b++){const k=a*NX+b,x=X0+b*CELL,z=Z0+a*CELL,nat=natural(x,z);let h=nat;
  if(IX[k]>=0){const i=IX[k],ox=x-cx[i],oz=z-cz[i],d=sqrt(D2[k])*CELL,lat=-ox*dz[i]+oz*dx[i],w=def.w; // lat>0 is right of travel
   const cur=kk[i],outer=-sign(cur)*lat,bend=wall[i],jag=noise2(x*9,z*9,def.seed+3);
   // the wall on the outside of a bend: flat where you turn in, then steeper and steeper up to a crumbling lip
   const u=clamp((outer-w*.12)/(w*.88+1.1),0,1),berm=bend*(def.berm||1.9)*(1+.1*jag)*(.3*u+.7*u**2.4)*(1-smooth(w+1.3,w+4.6,outer));
   const base=ey[i]+jy[i]*(1-smooth(w-.2,w+2.6,d)*.85)-tilt[i]*clamp(lat,-w-.6,w+.6),on=1-smooth(w+.6,w+4.2+min(9,abs(base-nat)*1.7),d);
   h=lerp(nat,base,on)+berm;
   // dirt thrown to the sides piles up along the edge
   h+=(def.edge??.17)*exp(-(((d-w-.75)/.55)**2))*(.75+.5*jag)*(1-bend*smooth(0,w,outer));
   MASK[k]=1-smooth(w-.3,w+1.4,d-bend*1.5*smooth(w*.4,w,outer));h+=(1-smooth(w-1.4,w-.2,d))*chop[i]*.05*(1+.5*(def.soft||0))*sin(i*ds*TAU/2.1+.55*sin(lat*1.7+i*ds*.21))*(.65+.35*sin(lat*2.3+i*ds*.5));LAT[k]=lat;SS[k]=i*ds;
   h+=MASK[k]*(noise2(x*22,z*22,2)*.012)+(1-MASK[k])*(rand()-.5)*.05;
  }else{h+=(rand()-.5)*.05;LAT[k]=z;SS[k]=-x}
  if(def.water?.to){const D=wetD(x,z);if(D<3.4)h=lerp(h,lerp(def.water.y-def.water.deep*(.75+.25*noise2(x*6,z*6,1)),h,smooth(-1.6,2.6,D)),IX[k]>=0?smooth(def.w+.3,def.w+2.4,sqrt(D2[k])*CELL):1);if(D<5)h+=.05*noise2(x*20,z*20,9)}
  HG[k]=h}
 // where the water stands: 1 under water
 WAT=null;if(def.water){const y=def.water.y,q=def.water.to?(x,z)=>wetD(x,z)<6:(x,z)=>z>def.water.from;WAT=new Uint8Array(NX*NZ);for(let k=0;k<NX*NZ;k++)if(HG[k]<y&&q(X0+k%NX*CELL,Z0+(k/NX|0)*CELL))WAT[k]=1}
 Object.assign(T,{M,L,ds,cx,cz,dx,dz,kk,jy,ey,tilt,wall,sand,mud,features,vmax:null,pi:null});
 // corner speed plan for the rivals, swept backwards for braking
 const v=new Float32Array(M);for(let i=0;i<M;i++)v[i]=min(27,sqrt((6.9*(def.slick||1)**1.6+7*abs(tilt[i]))/max(.004,abs(kk[i]))));
 for(let q=0;q<2;q++)for(let i=M-1;i>=0;i--){const nx=v[at(i+1)];const up=clamp((ey[at(i+6)]-ey[at(i-6)])/(12*ds),-.6,.6);v[i]=min(v[i],sqrt(nx*nx+2*(jy[i]>.22?.7:clamp(3+5.9*up,1.3,4.6))*ds))}
 T.vmax=v;T.cps=splits();return T;
}
/* two timing points, a third and two thirds of the way round, moved to where nobody is in the air. metres from the start line */
function splits(){const o=[];for(const k of[1,2])for(let n=0;n<90;n++){const s=T.L*k/3+(n%2?1:-1)*(n+1>>1)*2;if(T.features.some(f=>s>f.d-7&&s<f.d+f.len+24)||[-8,-4,0,4,8].some(q=>abs(T.kk[((T.start+round((s+q)/T.ds))%T.M+T.M)%T.M])>(T.street?.004:.02)))continue;o.push(s);break}while(o.length<2)o.push(T.L*(o.length+1)/3);return o}
const hAt=(x,z)=>{if(T.street)return 0;const u=clamp((x-X0)/CELL,0,NX-1.001),v=clamp((z-Z0)/CELL,0,NZ-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*NX+i;return(HG[k]*(1-a)+HG[k+1]*a)*(1-b)+(HG[k+NX]*(1-a)+HG[k+NX+1]*a)*b};
const maskAt=(x,z)=>{if(T.street)return 1;const i=clamp(round((x-X0)/CELL),0,NX-1),j=clamp(round((z-Z0)/CELL),0,NZ-1);return MASK[j*NX+i]};
/* the worn tyre lines, as heights to look up: k on straights, j in bends. empty until the picture side has drawn them */
const GROOVE={k:null,j:null};
const dirty=new Set();
function rut(x,z,amt){if(T.street)return; // press a rut and throw a little dirt to both sides
 const i=round((x-X0)/CELL),j=round((z-Z0)/CELL);if(i<2||j<2||i>NX-3||j>NZ-3)return;const k=j*NX+i;if(RUT[k]>.13)return;
 HG[k]-=amt;RUT[k]+=amt;for(const q of[1,-1,NX,-NX]){HG[k+q]+=amt*.12}dirty.add(k)}

/* ---------- Bike ---------- */
/* the six dirt tracks, and the name each layout keeps its records under: a new ending starts every time afresh */
const DIRT=TRACKS.filter(t=>!t.street),gid=t=>t.id+'4';
const GR=9.81,WX=.7225,WY=-.5,RAD=.335,INERTIA=.42; // 1445 mm wheelbase
/* bike setup: gearing, springs and tyres, each -1, 0 or 1. a soft-ground tyre bites in sand and mud, a hard one on packed dirt */
const geared=(S,g)=>g?{...S,top:S.top.map(v=>v*(1+g*.075))}:S;
const tyreMu=t=>T.street?T.rain?1-t*.05:1+t*.035:t?1+t*(.42-clamp((T.soft||0)+(T.rain?.45:0),0,1))*.13:1;
const newBike=(id,o)=>({id,sp:null,assist:true,x:0,y:0,z:0,vx:0,vy:0,vz:0,psi:0,th:0,w:0,phi:0,cr:.08,cf:.08,gr:0,gf:0,sr:0,sf:0,steer:0,lean:0,gear:0,rpm:1.8,shift:0,kick:0,clutch:0,spin:0,slip:0,air:0,crash:0,lap:0,ti:0,s:0,off:0,lat:0,line:0,fin:0,lapT:0,best:0,last:0,rutD:0,body:null,auto:true,in:{g:0,b:0,rb:0,s:0,l:0,c:0},wash:0,cut:0,su:{g:0,s:0,t:0},...o});
function place(b,i,lat,v=0){i=((i%T.M)+T.M)%T.M;b.ti=i;b.x=T.cx[i]-T.dz[i]*lat;b.z=T.cz[i]+T.dx[i]*lat;b.psi=atan2(-T.dz[i],T.dx[i]);
 const fx=T.dx[i],fz=T.dz[i],m=(hAt(b.x+fx*.5,b.z+fz*.5)-hAt(b.x-fx*.5,b.z-fz*.5));b.y=hAt(b.x,b.z)+.78;b.th=Math.atan(m);b.vx=fx*v;b.vz=fz*v;b.vy=m*v;
 Object.assign(b,{w:0,phi:0,crash:0,body:null,air:0,steer:0,off:0,gear:v>8&&b.sp.top.length>1?1:0,rpm:3,shift:0,cr:.08,cf:.08})}
/* line up behind a gate that stands beside the lap line, as real start straights do */
function placeGate(b,lane){const g=T.gate,z=(lane-(g.n-1)/2)*g.gap,i=T.pi??=(()=>{let k=0,d=1e9;for(let q=0;q<T.M;q++){const r=(T.cx[q]-g.x+10)**2+(T.cz[q]-g.z-9)**2;if(r<d){d=r;k=q}}return k})();place(b,i,0);b.x=g.x-cos(g.psi)*1.45;b.z=g.z+z;b.psi=g.psi;b.y=hAt(b.x,b.z)+.78;b.th=0;b.vx=b.vz=b.vy=0}
/* ---------- How the bike rides on dirt. The feel of it lives in these numbers ---------- */
const RIDE={
 bar:13,             // how quickly the bars follow your thumb, per second
 roll:16,damp:.82,   // how quickly the bike tips into a lean, and how well it settles there
 direct:.55,         // share of a turn that starts straight from the bars. the rest waits for the lean
 front:.12,rear:.17, // the angle to the ground where each tyre grips best, radians
 fade:[.13,.27],     // grip lost far beyond that angle, with assists and without
 hold:[1.5,.7],      // how strongly the rider pulls a slide straight
 help:.9,            // how firmly the rider steers towards the turn you asked for
 shift:[.5,.42],gas:[.3,.4],brake:[.45,.1], // how much the rider's own weight evens out the two wheels, and how much more on the gas or the brakes
 power:[.52,.08],easy:.3, // how much of the back tyre full gas leaves for the turn, and how much more once it is sliding (assists)
 light:2.6,          // sideways grip that is always left while a wheel is down, even over a crest (assists)
 yaw:.2,lock:.75,    // how hard the bike is to spin round, how far the bars turn
 ruts:.65};           // how much of the worn lines the wheels feel
/* sideways grip against slide: climbs to a peak, then fades gently, so a slide gives warning */
const bite=(x,fade)=>{const a=abs(x);return sign(x)*(a<1?a*(1.5-.5*a*a):1-fade*smooth(1,4.5,a))};
/* the worn lines under a wheel: the same picture the ground is drawn with */
const tap=(q,u,v)=>{u=(u-floor(u))*128;v=(v-floor(v))*512;const i=u|0,j=v|0,a=u-i,c=v-j,i1=(i+1)&127,j0=(j&511)*128,j1=((j+1)&511)*128;return(q[j0+(i&127)]*(1-a)+q[j0+i1]*a)*(1-c)+(q[j1+(i&127)]*(1-a)+q[j1+i1]*a)*c};
function rutAt(b,x,z){if(!GROOVE.k||T.street||!T.wall)return 0;const i=b.ti,ox=x-T.cx[i],oz=z-T.cz[i],lat=oz*T.dx[i]-ox*T.dz[i],l=abs(lat);if(l>7.4)return 0;const s=(i*T.ds+ox*T.dx[i]+oz*T.dz[i])/24,w=T.wall[i],g=T.kk[i]>0?-1:1;
 return((w<1?tap(GROOVE.k,lat/8,s)/255-.5:0)*(1-.75*w)+(w>0?(tap(GROOVE.j,lat*g/12+.5,s)/255-.5)*w:0))*.3*RIDE.ruts*smooth(7.5,5.5,l)*smooth(.35,.8,maskAt(x,z))}
function wheelStep(b,lx,rear,drive,brake,dt){
 const c=cos(b.th),s=sin(b.th),fx=cos(b.psi),fz=-sin(b.psi),ox=lx*c-WY*s,oy=lx*s+WY*c,px=b.x+fx*ox,pz=b.z+fz*ox,py=b.y+oy;
 // the ground under the wheel, worn lines and all. a tyre is wide enough to bridge the smallest of them
 const dr_=!T.street&&GROOVE.k,r0_=dr_?rutAt(b,px,pz):0,r1_=dr_?rutAt(b,px+fx*.2,pz+fz*.2):0,r2_=dr_?rutAt(b,px-fx*.2,pz-fz*.2):0;
 const m=(hAt(px+fx*.22,pz+fz*.22)-hAt(px-fx*.22,pz-fz*.22)+(r1_-r2_)*1.1)/.44,q=1/sqrt(1+m*m),d=(py-hAt(px,pz)-(r0_*2+r1_+r2_)/4)*q-RAD;
 let cmp=0,N=0,f=0,vt=0;
 const vf=b.vx*fx+b.vz*fz;
 if(d<0){cmp=-d;const cx=ox+m*q*RAD,cy=oy-q*RAD,vx=vf-b.w*cy,vy=b.vy+b.w*cx,vn=-vx*m*q+vy*q;vt=vx*q+vy*m*q;
  // rising-rate shock at the back, softer fork at the front, hydraulic stop in the last few centimetres
  const c0=max(0,-vn),r0=max(0,vn),kS=(1+.17*b.su.s)*(T.street?2.3:1),kD=(1+.1*b.su.s)*(T.street?1.5:1),sp=(rear?52*cmp+205*cmp*cmp:54*cmp+165*cmp*cmp)*kS,comp=(c0<1.6?8.4*c0:13.4+7*(c0-1.6))*kD,reb=(r0<.7?8.2*r0:5.7+4.6*(r0-.7))*(1+1.6*(b.soak||0))*kD;
  N=clamp(sp+(cmp>.25?(cmp-.25)*(620+60*c0)*max(.12,1-2.2*r0):0)+comp-reb,0,190);
  // grip fades a little as load rises and as the wheel spins up
  const on=maskAt(px,pz),so=T.soft||0,sn=b.sn||0,md=b.md||0,wt=b.wt||0,mu=(1-.09*sn)*(1-.17*md)*(1-.12*wt)*(rear?1:1-.13*sn*(1-b.in.g))*(T.slick||1)*(b.mu||1)*lerp(.88,1.3,on)*clamp(1.05-.0028*N,.86,1.05)*(rear?1-(b.assist?.07:.17)*smooth(.8,6,b.slip):1),lim=mu*N;b.load=b.load||[0,0];b.load[rear]=N;b.lm[rear]=lim;
  // a tyre already busy cornering has less left to drive or brake with: too much gas in a bend spins the back wheel
  const fl=!T.street&&rear?lim*sqrt(max(.1,1-(b.assist?RIDE.power[0]+RIDE.easy*smooth(.16,.4,b.dr||0):RIDE.power[1])*(b.ask||0)**2)):lim;
  let want=drive-(abs(vt)>.4?sign(vt)*brake:vt*brake*2)-(T.street?.006:.07+.035*so*(on>.4?1:1.8)+.055*sn+.035*md+.13*wt)*vt;
  f=clamp(want,-fl,fl);b[rear?'exR':'exF']=want-f;
  // half the drive and brake force acts through the centre of mass, standing in for the rider moving around
  const h=f*(b.assist?.52:.3),g=f-h;const ax=-m*q*N+q*f,ay=q*N+m*q*f;b.vx+=fx*ax*dt;b.vz+=fz*ax*dt;b.vy+=ay*dt;
  const tx=-m*q*N+q*g,ty=q*N+m*q*g;b.w+=(cx*ty-cy*tx)/INERTIA*dt;
  // cross slope, which is what makes a berm work
  const rx=-fz,rz=fx,ms=(hAt(px+rx*.35,pz+rz*.35)-hAt(px-rx*.35,pz-rz*.35))/.7,push=-N*clamp(ms,-1.1,1.1)/sqrt(1+ms*ms);
  b.vx+=rx*push*dt;b.vz+=rz*push*dt;b.ps+=push;b.lq[rear]=abs(f);b.ms+=ms*.5;b.N+=N;b.lim+=lim;b.fx+=abs(f);
 }
 return[min(cmp,.36),d<0?1:0,vt]}
/* ---------- Engine and gearbox. sp is the machine's own torque curve, gearing and limits ---------- */
const torque=(c,r)=>{for(let i=1;i<c.length;i++)if(r<=c[i][0]){const a=c[i-1],b=c[i];return lerp(a[1],b[1],(r-a[0])/(b[0]-a[0]))}return 0};
/* electric: one gear, full pull from a standstill, then steady power, and light braking from the motor off the throttle */
function motorStep(b,dt){const i=b.in,S=b.sp,vf=abs(b.vf||0),wr=vf/S.top[0]*S.rated+(b.slip>0?min(1.3,b.slip*.3):0);b.gear=b.shift=b.kick=b.clutch=b.cut=0;
 b.rpm+=(min(S.limit,b.gr?wr:i.g?S.limit*i.g:wr)-b.rpm)*min(1,(b.gr?22:5)*dt);if(!b.gr||i.c)return 0;return i.g>.01?i.g*S.pow*torque(S.curve,b.rpm)/S.top[0]:vf>1?-1.7*wr/S.rated:0}
function engineStep(b,dt){
 if(b.sp.ev)return motorStep(b,dt);
 const i=b.in,S=b.sp,R=S.rated,n=S.top.length-1,vf=abs(b.vf||0),wr=vf/S.top[b.gear]*R+(b.slip>0?min(R*.22,b.slip*.5):0);let f=0;
 b.shift=max(0,b.shift-dt);b.kick=max(0,b.kick-dt);b.cut=max(0,b.cut-dt);
 if(i.c&&!b.clutch)b.clutch=1;if(!i.c&&b.clutch){b.clutch=0;if(i.g>.4&&b.rpm>R*.6)b.kick=.3}
 if(b.clutch||b.shift>0||!b.gr){let t=(b.gr||b.clutch||b.shift)?(i.g?R*.26+i.g*R*.76:S.idle):max(S.idle,i.g?S.limit:R*.35);if(b.rpm>S.limit-.25)b.cut=.045;if(b.cut)t=R*.8;b.rpm+=(t-b.rpm)*min(1,(i.g?(S.stroke==2?9:7):S.stroke==2?4.5:6)*dt)}
 else{const lo=b.gear==0?S.idle+i.g*R*.54:S.idle+i.g*R*.22,r=min(S.limit,max(wr,lo));b.rpm+=(r-b.rpm)*min(1,22*dt);if(b.rpm>S.limit-.1)b.cut=.04;
  f=b.cut?0:i.g*S.pow*torque(S.curve,b.rpm)/S.top[b.gear]*(b.kick>0?1.45:1);if(!i.g&&vf>1)f=-(S.stroke==2?1.1:2.3)*wr/R}
 if(b.auto&&!b.shift&&b.gr&&!b.clutch){if(wr>R*.965&&b.gear<n&&b.slip<2){b.gear++;b.shift=T.street?.05:.11}else if(b.gear>0&&vf/S.top[b.gear-1]*R<R*.835&&wr<R*.68){b.gear--;b.shift=T.street?.06:.08}}
 return f}
const shiftBy=(b,d)=>{const g=clamp(b.gear+d,0,b.sp.top.length-1);if(g!=b.gear&&!b.shift){b.gear=g;b.shift=T.street?.05:.1}};
const on0=b=>b.gr||b.gf;
/* Turning on dirt. The rider leans the bike, the lean asks for a turn, and two separate tyres have to supply it.
   The front goes where the rider steers it. The back only follows, and lets go first when the gas or the brake is using it up. */
function dirtTurn(b,dt,vs,rx,rz,fx,fz,v){
 const R=RIDE,A=b.assist?0:1,s=b.steer,sp=max(abs(b.vf),.5),sg=b.vf<-.3?-1:1,go=max(abs(b.vf),3);
 b.om=b.om||0;b.grip=(b.grip||10)+(clamp(b.lim,4,13)-(b.grip||10))*min(1,10*dt);
 // how hard this ground and this bank let you turn. at walking pace the bars only go so far round
 const bank=clamp(-b.ms*sign(s),0,1)*7,most=min(b.grip*1.04+bank,sp*sp*.5),ask=s*most*(1-.45*smooth(.1,.7,b.wash||0));
 if(!b.crash){const t=clamp(Math.atan(ask/GR),-.95,.95);b.wr=clamp((b.wr||0)+((t-b.phi)*R.roll*R.roll-2*R.damp*R.roll*(b.wr||0))*dt,-9,9);b.phi+=b.wr*dt}
 const want=lerp(clamp(GR*Math.tan(clamp(b.phi,-1.1,1.1)),-most,most),ask,R.direct),slide=sp>3?atan2(vs,abs(b.vf)):0;b.dr=abs(slide);b.ask=abs(want)/max(1,most);
 if(A&&!b.crash&&b.dr>1.05&&v>6)wipe(b,'Slid out');
 // sideways grip left at each end, after drive and brakes have had their share. weight shifts it from one end to the other
 const L=b.lm,Q=b.lq;if(!A)for(const n of[0,1])if(n?b.gr:b.gf)L[n]=max(L[n],RIDE.light);b.lr_=lerp(b.lr_||7,L[1]||(b.lr_||7),min(1,14*dt));let f=sqrt(max(L[0]*L[0]-Q[0]*Q[0]*.9,L[0]*L[0]*.12)),r=sqrt(max(L[1]*L[1]-Q[1]*Q[1]*.96,L[1]*L[1]*.07))*(1-.22*smooth(1,6,b.slip)-.3*b.lock);
 // a worn rut holds the tyres like a rail
 {const c=RUT[clamp(round((b.z-Z0)/CELL),0,NZ-1)*NX+clamp(round((b.x-X0)/CELL),0,NX-1)],q=1+min(.1,c||0)*1.3;f*=q;r*=q}
 if(b.gf&&b.gr){const m=(L[0]+L[1])/2,e=min(1,R.shift[A]+R.gas[A]*b.in.g+R.brake[A]*max(b.lv||0,b.lr||0)),kf=f/max(.1,L[0]),kr=r/max(.1,L[1]);f=lerp(L[0],m,e)*kf;r=lerp(L[1],m,e)*kr}const rt_=min(1,34*dt);b.qf=(b.qf||0)+(f-(b.qf||0))*rt_;b.qr=(b.qr||0)+(r-(b.qr||0))*rt_;
 const aim=-want/sp*sg-slide*R.hold[A]*(1+(A?0:2)*smooth(.5,.85,b.dr)),tf=atan2(vs-b.om*WX,go),tr=atan2(vs+b.om*WX,go);
 // the steady pull this turn needs, plus whatever it takes to get there. in a slide that points the bars the other way
 let u=clamp(2*sin(Math.asin(clamp((want-b.ps)/max(2,b.qf+b.qr),-1,1))/3)+(b.om-aim)*R.help,-1.25,1.25),bar=tf+u*R.front;if(abs(bar)>R.lock){bar=sign(bar)*R.lock;u=(bar-tf)/R.front}b.bar=bar;
 const F=b.qf*bite(u,R.fade[A]),B=-b.qr*bite(tr/R.rear,R.fade[A]),k=smooth(1.5,4.5,sp),slow=-sign(vs)*b.grip*min(1,abs(vs)/max(4,sp)/.06),a=lerp(slow,F+B,k);
 b.vx+=rx*a*dt;b.vz+=rz*a*dt;b.sideSlip=abs(vs);b.lu=(b.lu||0)+(min(1,abs(a)/max(4,b.lim))-(b.lu||0))*min(1,14*dt);
 return b.om=clamp(b.om+lerp((aim-b.om)*12,WX*(B-F)/R.yaw+(aim-b.om)*2,k)*dt,-4.5,4.5)}
function stepBike(b,dt){
 if(b.crash){b.crash-=dt;const r=b.body;r.vy-=GR*dt;r.x+=r.vx*dt;r.y+=r.vy*dt;r.z+=r.vz*dt;r.a+=r.w*dt;const g=hAt(r.x,r.z)+.22;if(r.y<g){r.y=g;if(r.vy<0)r.vy*=-.3;const k=1-(T.street?.5+6/max(3,hypot(r.vx,r.vz)):2.6)*dt;r.vx*=k;r.vz*=k;r.w*=1-4*dt}if(T.street){fence(b,r);const q=1-(b.crash<1.4?.5:.06)*dt;b.vx*=q;b.vz*=q}
  b.in.g=b.in.b=b.in.s=b.in.l=0;b.phi+=(1.42*(b.fall||1)-b.phi)*min(1,5*dt)}
 const i=b.in,fx=cos(b.psi),fz=-sin(b.psi),rx=-fz,rz=fx;
 b.vf=b.vx*fx+b.vz*fz;b.vy-=GR*dt;const v=hypot(b.vx,b.vz),dr=1-(T.street?.003+(.00076-.0002*(b.tuck||0))*v*(1-.34*(b.dft||0)):.012+.0011*v)*dt,st=T.street;b.vx*=dr;b.vz*=dr;
 b.steer+=(i.s-b.steer)*min(1,(st?6:RIDE.bar)*(b.quick||1)*dt);if(st)b.tuck=(b.tuck||0)+((i.g>.8&&!i.b&&abs(b.steer)<.25&&b.vf>30?1:0)-(b.tuck||0))*min(1,3*dt);b.lean+=(i.l-b.lean)*min(1,8*dt);
 let drive=b.crash?0:engineStep(b,dt);b.ms=b.N=b.lim=b.fx=b.ps=0;b.exR=b.exF=0;(b.lm??=[0,0])[0]=b.lm[1]=0;(b.lq??=[0,0])[0]=b.lq[1]=0;
 // what the bike is riding through: deep sand, wet mud, standing water
 if(T.sand){const e=smooth(T.w+2,T.w,b.off||0);b.sn=T.sand[b.ti]*e;b.md=T.mud[b.ti]*e;if(WAT){const c=clamp(round((b.z-Z0)/CELL),0,NZ-1)*NX+clamp(round((b.x-X0)/CELL),0,NX-1);b.wt=(b.wt||0)+((WAT[c]&&on0(b)?1:0)-(b.wt||0))*min(1,14*dt)}else b.wt=0}
 // with assists the gas eases off before a slide goes too far
 if(!st&&b.assist&&drive>0){drive*=1-.8*smooth(.42,.75,b.dr||0);if(b.gr&&b.vf>4)drive=min(drive,(b.lr_||7)*(1.22-.2*smooth(.3,.9,b.ask||0))*sqrt(max(.1,1-(RIDE.power[0]+RIDE.easy*smooth(.16,.4,b.dr||0))*(b.ask||0)**2)))}
 // brakes: the lever builds up over a tenth of a second. holding it at a standstill keeps the bike still, then rolls it backwards
 b.lv=(b.lv||0)+clamp(i.b-(b.lv||0),-14*dt,10*dt);b.lr=(b.lr||0)+clamp(i.rb-(b.lr||0),-14*dt,10*dt);b.still=i.b&&!i.g&&!b.crash&&b.vf<.6?(b.still||0)+dt:0;
 const back=b.still>.55,nose=on0(b)?clamp(-wrap(b.th-Math.atan((hAt(b.x+fx*.7,b.z+fz*.7)-hAt(b.x-fx*.7,b.z-fz*.7))/1.4)),0,1):0;
 let rb=b.crash?3:max(b.lv*(st?2.8:7),b.lr*(st?4.5:7.5)),fb=b.crash?3:b.lv*(st?10.6:9.5);if(back){drive=b.vf>-1.6?-2.5:0;rb=fb=0}
 // with assists the brake beats the throttle, and the front eases off before the back wheel comes up
 else if(b.assist&&!b.crash){if(drive>0)drive*=1-b.lv;fb*=1-.8*(st?smooth(.05,.2,nose):smooth(.1,.32,nose));
  // and both let go a little before a braking slide goes too far
  if(!st&&v>4){const d=b.dr||0,e=1-.85*smooth(.12,.5,d);rb*=i.b>.3?1-.94*smooth(.05,.2,d):e;fb*=e}}
  // all that power would only lift the front wheel: hold it back as the front comes up
  if(st&&drive>0)drive=min(drive,b.assist?8.6:11.5)*(b.assist?1-smooth(.03,.16,wrap(b.th)):1);
 let vt;[b.cr,b.gr,vt]=wheelStep(b,-WX,1,drive,rb,dt);// a locked back wheel stops turning, in a slide or when the brake is pulled in the air
 b.held=(b.held||0)+((st||b.crash?0:b.gr?b.lock||0:i.b||i.rb?1:0)-(b.held||0))*min(1,18*dt);b.sr-=((b.gr?vt:b.vf*.98+(i.g?4:0))+b.slip)*(1-.97*b.held)/RAD*dt;
 [b.cf,b.gf,vt]=wheelStep(b,WX,0,0,fb,dt);b.sf-=(b.gf?vt:b.vf*.97)/RAD*dt;
 b.slip+=((b.gr?max(0,b.exR)*.9:0)-b.slip)*min(1,12*dt);b.lock=(b.lock||0)+((!st&&b.gr&&rb>1&&b.exR<-.5?1:0)-(b.lock||0))*min(1,10*dt);
 const on=b.gr||b.gf,vs=b.vx*rx+b.vz*rz;
 let om=0,wob=0;
 b.soak=max(0,(b.soak||0)-dt*(on?2.4:.8));if(on&&b.soak&&!b.crash){const g=(hAt(b.x+fx*.7,b.z+fz*.7)-hAt(b.x-fx*.7,b.z-fz*.7))/1.4,up=b.vy-g*b.vf;if(up>0)b.vy-=up*min(1,24*min(1,b.soak*1.6)*dt)}
 if(on)b.tg=0;else if(!b.crash){let t=b.tg||.4;for(let q=0;q<2;q++){const h=b.y-.74-hAt(b.x+b.vx*t,b.z+b.vz*t);t=clamp((b.vy+sqrt(max(0,b.vy*b.vy+2*GR*h)))/GR,0,3)}b.tg=t}
 // load the suspension by weighting the back on the face, let go at the lip for extra lift
 if(on&&!b.crash){if(b.lean<-.4){b.pre=min(1,(b.pre||0)+dt*3);b.vy-=2.2*dt}else if(b.pre){if(b.lean>-.25){if(b.vy>.6)b.vy+=.75*b.pre;b.pre=0}}}else b.pre=0;
 b.hs=max(0,(b.hs||0)-dt*(b.hs>.5?1.2:.8));
 if(on&&!st)om=dirtTurn(b,dt,vs,rx,rz,fx,fz,v);
 else if(on){
  // tyres share one grip budget between driving and turning
  b.grip=(b.grip||10)+(clamp(b.lim,4,st?18:13)-(b.grip||10))*min(1,10*dt);// a worn rut holds the tyres like a rail
  const rut_=st?0:RUT[clamp(round((b.z-Z0)/CELL),0,NZ-1)*NX+clamp(round((b.x-X0)/CELL),0,NX-1)],lim=max(sqrt(max(0,b.lim*b.lim-b.fx*b.fx*.55)),b.lim*.42)*(1+min(.1,rut_)*1.3),sv=abs(vs),
  /* dirt tyres work at an angle: grip builds as the bike starts to slide, peaks, then falls away gently, so a slide warns before it goes. a spinning or locked back wheel holds less */
  sa=sv/max(4,abs(b.vf)),hold=lim*(1-.16*smooth(1,6,b.slip)-.2*b.lock)*(1-(b.assist?.12:.24)*smooth(.16,.7,sa)),a=st?clamp(-vs*26,-lim,lim):-sign(vs)*hold*min(1,sa/.06);b.vx+=rx*a*dt;b.vz+=rz*a*dt;b.sideSlip=sv;b.lu=(b.lu||0)+(min(1,abs(a)/max(4,lim))-(b.lu||0))*min(1,14*dt);
  /* the front bites with the weight that is on it: brake or lean forward to turn in, a light front runs wide */
  if(!st){const L=b.load||[1,1],n=(b.gf?L[0]:0)+(b.gr?L[1]:0);b.bite=(b.bite??1)+((n>1?lerp(b.assist?.9:.8,1.07,smooth(.08,.5,(b.gf?L[0]:0)/n))+max(0,b.lean)*.06:.9)-(b.bite??1))*min(1,9*dt)}
  const s=b.steer,sp=max(abs(b.vf),.5),bank=clamp(-b.ms*sign(s),0,1)*7,cap=min((b.grip*1.04+bank)/sp,sp*.5);
  om=-s*cap*(1-.45*smooth(.1,.7,b.wash||0))*(st?1:b.bite)*(b.gf?1:.45)*sign(b.vf||1);
  if(b.gr&&abs(s)>.2&&sp>4)om-=s*(min(b.slip,5)*(st?.1:b.assist?.13:.18)+(i.b>.5?st||!b.assist?.35:.35*(1-smooth(.08,.25,b.dr||0)):0)+b.lock*(b.assist?.5:.8)); // the rear steps out on the gas or the brake
  const drift=sp>3?atan2(vs,abs(b.vf)):0;b.dr=abs(drift);
  // past the point of no return the bike goes down on its side
  if(!st&&!b.assist&&!b.crash&&b.dr>1.05&&v>6)wipe(b,'Slid out');
  om-=drift*3.6*(1-abs(s)*.45);
  const tgt=clamp(Math.atan(om*b.vf/GR)*-1.0,-(st?1.05:.95),st?1.05:.95);if(!b.crash)b.phi+=(tgt-b.phi)*min(1,9*dt);
  b.om=(b.om||0)+(om-(b.om||0))*min(1,12*dt);
 }else{
  // whip: steer in the air to lay it over
  const hd=atan2(-b.vz,b.vx),e=wrap(hd-b.psi),s=b.steer;nl=b.assist?smooth(.14,.5,b.tg):1;
  // the whip is an angle you hold, not a spin: with assists it straightens itself before the ground arrives
  om=clamp(wrap(hd-s*(b.assist?.62:.68)*nl*smooth(.02,.2,b.air)-b.psi)*(b.assist?6:4),-3.4,3.4);if(b.assist&&!b.crash){b.vx+=rx*s*3*dt;b.vz+=rz*s*3*dt}
  if(!b.crash)b.phi+=(s*(b.assist?.9:1.05)*nl-b.phi)*min(1,(b.assist?6:4.2)*dt);b.om=(b.om||0)+(om-(b.om||0))*min(1,7*dt)}
 if(on&&b.hs&&!st)wob=sin((b.wob=(b.wob||0)+dt*52))*b.hs*(b.assist?.3:1.2)*smooth(6,14,abs(b.vf));
 if(!b.crash)b.psi+=(b.om+wob)*dt;
 // pitch
 const ahead=on?b.vf*.35:b.vf*clamp(b.tg,.1,1.2),m=(hAt(b.x+fx*(ahead+.6),b.z+fz*(ahead+.6))-hAt(b.x+fx*(ahead-.6),b.z+fz*(ahead-.6)))/1.2,m0=(hAt(b.x+fx*.7,b.z+fz*.7)-hAt(b.x-fx*.7,b.z-fz*.7))/1.4,rel=wrap(b.th-Math.atan(m0));
 if(!b.crash){let l=-b.lean;if(on&&b.assist){if(l*rel>0&&abs(rel)>.26)l=0;const r=clamp(rel,-1.3,1.3);if(!(b.gr&&b.gf))b.w-=(r*6+sign(r)*max(0,abs(r)-.3)*46)*dt;b.w=clamp(b.w*(1-1.6*dt),-5,5)}
  else if(on&&!(b.gr&&b.gf)){const r=clamp(rel,-1.3,1.3),e=max(0,abs(r)-.42);if(l*rel<.2)b.w-=(sign(r)*e*38+b.w*(e?1.8:0))*dt}
  if(on)b.w+=(l*5.2-b.w*2.4-(b.gr&&b.gf?0:clamp(rel,-.9,.9)*(l>.3?2:7.5)))*dt;
  else{const fly=lerp(Math.atan(m),atan2(b.vy,max(4,b.vf))*.75,smooth(.3,1,b.tg));
   // assists: lean picks an attitude and the rider holds it. without them lean is a torque, and flips are yours to make or regret
   if(b.assist)b.w+=(clamp(wrap(fly+l*.4*smooth(.08,.35,b.tg)+(i.g-.5)*.05-max(i.b,i.rb)*.12-b.th)*30,-13,13)-b.w*9)*dt;
   else b.w+=((abs(l)>.15?l*5*(1-.45*smooth(.35,.8,wrap(b.th-fly)*sign(l))):clamp(wrap(fly-b.th)*16,-13,13))+(i.g-.4)*1.1-max(i.b,i.rb)*3.2-b.w*(abs(l)>.15?2.8:6.4))*dt;b.w=clamp(b.w,-6.5,6.5);b.vi=-b.vy;if(!b.air&&v>8&&b.vy>1)b.vy*=1-.13*smooth(.3,1,abs(b.steer));b.air+=dt}
  if(on&&b.air){if(b.air>.3){b.soak=clamp(.45+(b.vi||0)*.09,0,1);if(b.air>.6&&rel<(b.assist?-.38:-.2))b.hs=min(1,b.air*.6);b.landed={t:b.air,rel,vi:b.vi||0,yaw:wrap(atan2(-b.vz,b.vx)-b.psi)};const y=abs(b.landed.yaw),hard=b.vi>3.5;if(b.tka>.55)wipe(b,'Still off the bike');else if(v>6&&y>(b.assist?1.25:.8))wipe(b,'Landed sideways');else if(hard&&rel<-(b.assist?1.15:.8))wipe(b,'Landed on the front wheel');else if(hard&&rel>(b.assist?1.5:1.3))wipe(b,'Landed too far back')}b.air=0}
  const hy=b.y+.9*cos(b.th)*cos(b.phi),hx=b.x-fx*.9*sin(b.th),hz=b.z-fz*.9*sin(b.th);if(hy<hAt(hx,hz)+.14&&!b.crash)wipe(b,rel>0?'Looped out':'Over the bars');
 }else b.w*=1-3*dt;
 b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.th+=b.w*dt;
 const gy=hAt(b.x,b.z)+(b.crash?.6:.16);if(b.y<gy){b.y=gy;if(b.vy<0)b.vy=0}
 // front brake while leaned right over makes the front push wide. hold it there without assists and it tucks
 if(!b.assist&&!b.crash&&on){const k=(st?smooth(.75,1,abs(b.phi)):smooth(.45,.8,abs(b.phi)))*smooth(.5,.9,i.b)*smooth(5,9,v);b.wash=max(0,(b.wash||0)+(k>.25?k:-2.5)*dt);if(b.wash>.95)wipe(b,'Front wheel tucked')}else b.wash=0;
 // chewing up the dirt
 b.rutD+=abs(b.vf)*dt;if(b.rutD>.45){b.rutD=0;if(b.gr&&!b.out&&maskAt(b.x,b.z)>.5)rut(b.x-fx*WX,b.z-fz*WX,(1+(T.soft||0)*.8)*(.0022+min(b.slip,5)*.0016)+(b.sideSlip>1?.003:0)+(b.lock||0)*.004)}
}
/* which way the track points, some metres further on */
const trackDir=(i,d)=>{const j=(i+round(d/T.ds))%T.M;return atan2(-T.dz[j],T.dx[j])};
function wipe(b,why){const fx=cos(b.psi),fz=-sin(b.psi);b.crash=1.9;b.why=why;b.fall=b.phi<0?-1:1;b.body={x:b.x,y:max(b.y+.4,hAt(b.x,b.z)+.5),z:b.z,vx:b.vx*.85+fx,vy:max(1.5,b.vy*.3)+1.8,vz:b.vz*.85+fz,a:b.th,w:-6};b.vx*=.6;b.vz*=.6;b.justCrashed=true;
 // on tarmac bike and rider both slide a long way: the bike just in front, the rider behind and to the side
 if(T.street){const r=b.body,f=-b.fall*1.5,p=.92/.6;b.vx*=p;b.vz*=p;r.vx=b.vx*.86-fz*f;r.vz=b.vz*.86+fx*f;r.vy=2.3;r.w=-4.6}}
/* progress along the lap: search near the last known point only, so cutting across gains nothing */
function track(b){const M=T.M;let bi=b.ti,bd=1e9;for(let k=-24;k<=44;k+=2){const i=((b.ti+k)%M+M)%M,d=(b.x-T.cx[i])**2+(b.z-T.cz[i])**2;if(d<bd){bd=d;bi=i}}
 const rel=i=>((i-T.start)%M+M)%M,a=rel(b.ti),c=rel(bi);let ev=0;if(a>M*.75&&c<M*.25){b.lap++;ev=1}else if(a<M*.25&&c>M*.75)b.lap--;
 b.ti=bi;b.s=c*T.ds;b.off=sqrt(bd);if(maskAt(b.x,b.z)>.4)b.off=min(b.off,T.w);b.lat=-(b.x-T.cx[bi])*T.dz[bi]+(b.z-T.cz[bi])*T.dx[bi];return ev}
const prog=b=>b.lap*T.L+b.s+(b.ahead||0);
/* rivals look ahead: move over for a slower or fallen rider, then drift back to their own line. close behind you they ride beside your dust, not in it, so nobody stands between the camera and your bike */
function traffic(list,me,dt){for(const b of list){if(b===me||b.crash)continue;let want=0,near=1e9,sd=0;const p=prog(b);for(const o of list){if(o===b||o.off_)continue;const d=prog(o)-p,e=o.lat-b.lat;if(d<.8||d>4+b.vf*.55||d>near)continue;if(o===me&&!o.crash&&d<9){if(abs(e)>2.5)continue;sd=b.sd||(abs(e)<.15?(b.id%2?1:-1):-sign(e));if(abs(o.lat+sd*1.9)>T.w-1)sd=-sd;near=d;want=o.lat+sd*1.9-b.lat||.01;continue}if(!o.crash&&b.vf<o.vf+.4)continue;if(abs(e)>1.5)continue;near=d;sd=0;want=(abs(e)<.15?(b.id%2?1:-1):-sign(e))*(1.7-abs(e))}b.sd=sd;const m=sd?3.4:2.6,g=clamp((b.lat-b.line)+want,-m,m);b.dg=(b.dg||0)+((want?g:0)-(b.dg||0))*min(1,(want?2.6:.8)*dt)}}
function aiDrive(b,skill){
 if(b.crash)return;const M=T.M,v=max(0,b.vf),J=q=>T.jy[(b.ti+round(q/T.ds))%M],face=v>8&&(J(v*.35)>.35||J(v*.7)>.35)&&J(0)<J(v*.35)+.3,la=round((T.gate&&b.lap<0?26:face?8+v*.9:4.5+v*.42)/T.ds),i=(b.ti+la)%M,k=T.kk[(b.ti+round((6+v*.5)/T.ds))%M];
 const lat=clamp(b.line+(b.dg||0)-sign(k)*smooth(.02,.05,abs(k))*1.6,-T.w+1.3,T.w-1.3),tx=T.cx[i]-T.dz[i]*lat,tz=T.cz[i]+T.dx[i]*lat;
 const e=wrap(atan2(-(tz-b.z),tx-b.x)-b.psi),on=b.gr||b.gf,kn=T.kk[(b.ti+round(v*.12/T.ds))%M],ff=clamp(kn*v*v/((b.grip||10)*1.04+7*abs(T.tilt[b.ti])),-.95,.95)-1.3*la*T.ds*kn; // lean for the bend itself, then correct
 b.in.s=on?clamp(-e*2.6+ff*(T.gate&&b.lap<0?0:1),-1,1):0;
 const wd=clamp((b.off-T.w+1)/4,0,1),tv=T.vmax[(b.ti+round(v*.18/T.ds))%M]*skill*(1-.3*wd);b.in.b=on&&v>tv+1.2?clamp((v-tv)*.3,0,1):0;b.in.g=v<tv?clamp((tv-v)*.7+.25,0,1)*min(1,.62+skill*.38):0;
 const fx=cos(b.psi),fz=-sin(b.psi),m=(hAt(b.x+fx*.7,b.z+fz*.7)-hAt(b.x-fx*.7,b.z-fz*.7))/1.4,r=wrap(b.th-Math.atan(m));b.in.rb=0;b.in.l=on&&r>.35?1:0;if(on&&r>.5)b.in.g=0;b.in.c=0}


/* ---------- The street: flat asphalt between two walls. Everything follows from the middle of the road and the racing line ---------- */
function road(def,A,sm){const{M,ds,cx,cz,dx,dz}=A,F=()=>new Float32Array(M),w=def.w,at=i=>((i%M)+M)%M,line=F(),wl=F().fill(w+1),wr=F().fill(w+1),kl=F(),kr=F(),lh=F(),lk=F(),v=F(),lx=F(),lz=F();
 {const a=def.rl,n=a.length;for(let i=0;i<M;i++){const u=i/M*n,j=floor(u)%n,f=u-floor(u),p=a[(j+n-1)%n],q=a[j],r=a[(j+1)%n],s=a[(j+2)%n];line[i]=.05*(2*q+(r-p)*f+(2*p-5*q+4*r-s)*f*f+(3*q-p-3*r+s)*f**3);lx[i]=cx[i]-dz[i]*line[i];lz[i]=cz[i]+dx[i]*line[i]}}
 for(let i=0;i<M;i++){const a=at(i-6),b=at(i+6);lh[i]=atan2(-(lz[b]-lz[a]),lx[b]-lx[a])}for(let i=0;i<M;i++)lk[i]=wrap(lh[at(i-8)]-lh[at(i+8)])/(16*ds);sm(lk,12,2);
 // more room outside the hard braking corners
 for(const[s,len,side,m]of def.run)for(let i=0;i<len/ds;i++){const k=at(def.start+round(s/ds)+i),d=i*ds;(side>0?wr:wl)[k]+=m*smooth(0,len*.4,d)*(1-smooth(len*.7,len,d))}
 // kerbs where the racing line brushes the edge in a bend
 for(let i=0;i<M;i++){let c=0;for(const q of[-60,-30,0,30,60])c=max(c,abs(A.kk[at(i+q)]));const e=smooth(.008,.014,c);kr[i]=e*smooth(w-2.6,w-1.7,line[i]);kl[i]=e*smooth(w-2.6,w-1.7,-line[i])}for(const k of[kl,kr]){sm(k,26,2);for(let i=0;i<M;i++)k[i]=smooth(.12,.4,k[i])}
 for(let i=0;i<M;i++){wl[i]+=kl[i]*.7;wr[i]+=kr[i]*.7}sm(wl,10,1);sm(wr,10,1);
 // how fast each point can be taken, swept backwards for braking
 const g=def.slick||1;for(let i=0;i<M;i++)v[i]=min(95,sqrt(11.9*g/max(.0005,abs(lk[i]))));for(let q=0;q<2;q++)for(let i=M-1;i>=0;i--){const n=v[at(i+1)];v[i]=min(v[i],sqrt(n*n+2*(8.4*g+.0007*n*n)*ds))}
 HG=MASK=RUT=LAT=SS=null;Object.assign(T,A,{jy:F(),ey:F(),tilt:F(),features:[],line,wl,wr,kl,kr,lx,lz,lh,lk,vmax:v,pi:null});T.cps=splits();return T}
/* where along the lap a loose thing is, starting from a guess */
function lapNear(x,z,i){const M=T.M;let bi=i,bd=1e9;for(let k=-30;k<=30;k+=2){const j=((i+k)%M+M)%M,d=(x-T.cx[j])**2+(z-T.cz[j])**2;if(d<bd){bd=d;bi=j}}return bi}
function fence(b,r){const i=r.i=lapNear(r.x,r.z,r.i??b.ti),l=-(r.x-T.cx[i])*T.dz[i]+(r.z-T.cz[i])*T.dx[i],R=T.wr[i]-.3,L=.3-T.wl[i];if(l<=R&&l>=L)return;const s=l>R?1:-1,d=l>R?l-R:L-l,nx=-T.dz[i]*s,nz=T.dx[i]*s,h=r.vx*nx+r.vz*nz;r.x-=nx*d;r.z-=nz*d;if(h>0){r.vx-=nx*h*1.3;r.vz-=nz*h*1.3}}
/* walls and kerbs: brush a wall and you scrape along it, hit it hard and you are off */
function edges(b,dt){b.scr=max(0,(b.scr||0)-dt);if(!b.scr)b.scs=0;const i=b.ti,l=b.lat,e=b.crash?.25:.42,q=b.crash?0:sin(b.phi)*.75,R=T.wr[i]-e-max(0,q),L=e-T.wl[i]+max(0,-q),w=T.w;b.kerb=!b.crash&&(l>w-.25&&T.kr[i]>.5||l<.25-w&&T.kl[i]>.5)?1:0;if(b.kerb&&b.gr)b.vy+=sin(b.s*TAU/.62)*b.vf*.012*dt*60*.35;
 if(l<=R&&l>=L)return;const s=l>R?1:-1,d=l>R?l-R:L-l,nx=-T.dz[i]*s,nz=T.dx[i]*s,h=b.vx*nx+b.vz*nz;b.x-=nx*d;b.z-=nz*d;b.lat-=s*d;if(h<=0)return;b.hitV=h;b.vx-=nx*h*1.12;b.vz-=nz*h*1.12;b.scr=.12;b.scs=s;
 if(b.crash)return;const k=1-min(.3,h*.018)-1.1*dt;b.vx*=k;b.vz*=k;if(h>(b.assist?11:7.5))wipe(b,'Hit the wall');else{const t=atan2(-T.dz[i],T.dx[i]),a=wrap(b.psi-t);if(a*s<0)b.psi-=a*min(1,.4+8*dt);b.om=(b.om||0)*.4}}
/* tuck in behind another bike and the air it has already moved lets you go faster */
function drafts(list,dt){for(const b of list){let q=0;if(b.vf>28&&!b.crash)for(const o of list){if(o===b||o.crash||o.gone)continue;const d=prog(o)-prog(b);if(d>2&&d<34&&abs(o.lat-b.lat)<1.5)q=max(q,(1-d/36)*(1-smooth(.7,1.5,abs(o.lat-b.lat))))}b.dft=(b.dft||0)+(q-(b.dft||0))*min(1,1.6*dt)}}
/* rivals look for a way past a slower bike on the side with more room, and leave space when side by side */
function lanes(list,me,dt){for(const b of list){if(b===me||b.crash||b.net)continue;const p=prog(b),M=T.M,own=T.line[b.ti]+b.line*.3;let want=0,near=1e9;for(const o of list){if(o===b||o.gone)continue;const d=prog(o)-p,e=o.lat-b.lat;if(abs(d)<2.6&&abs(e)<1.7){want=o.lat-(e>=0?1:-1)*1.75-own;near=0;break}if(d<.8||d>5+max(0,b.vf-o.vf)*1.8+b.vf*.12||d>near)continue;if(!o.crash&&b.vf<o.vf+.3&&d>4)continue;if(abs(o.lat-own)>1.7)continue;near=d;const k=T.kk[(b.ti+round((d+b.vf*.9)/T.ds))%M],r=T.w-1-o.lat,l=T.w-1+o.lat,s=r<1.8?-1:l<1.8?1:abs(k)>.006?sign(k):r>l?1:-1;want=o.lat+s*1.8-own}
  b.dg=(b.dg||0)+clamp((near<1e9?want:0)-(b.dg||0),-(near<1e9?3.4:1.3)*dt,(near<1e9?3.4:1.3)*dt)}}
/* a street rival: lean for the bend itself, then correct for drifting off the line and for pointing the wrong way */
function roadDrive(b,skill){if(b.crash)return;const M=T.M,v=max(1,b.vf||0),i=b.ti,p=(i+round(v*.15/T.ds))%M,aim=clamp(T.line[i]+(b.dg||0)+b.line*.3,.9-T.w,T.w-.9),y=clamp(b.lat-aim,-3,3),h=clamp(wrap(b.psi-T.lh[(i+round(v*.05/T.ds))%M]),-.5,.5),g=min((b.grip||10)*1.04,v*v*.5);
 b.in.s=clamp((T.lk[p]*v*v-2.3*y+2.9*v*h)/g,-1,1);const tv=T.vmax[(i+round(v*.12/T.ds))%M]*skill;b.in.b=v>tv+.8?clamp((v-tv)*.28,0,1):0;b.in.g=v<tv?clamp((tv-v)*.6+.2,0,1):0;b.in.rb=b.in.l=b.in.c=0}
