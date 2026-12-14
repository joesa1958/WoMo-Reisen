
function st(id,nights=2){return {id,name:'Ort '+id,nights,status:'fav',chosen:'c'+id,legIn:{km:100,h:2,toll:4},candidates:[{id:'c'+id,name:'Camp '+id,price:30,scores:{a:10,b:8},lat:50,lon:9}]}}
function fresh(){return ensure({profile:{criteria:[{k:'a',label:'Ruhe'},{k:'b',label:'Lage'}],weights:{a:1,b:9},home:{lat:52,lon:10}},trips:{t:{name:'Demo',period:'10 Nächte',start:'2028-02-28',stations:[st('x'),st('y',1)],homeLeg:{km:160,h:3,toll:7},inbox:[{id:'i',status:'neu',who:'J',ts:1,text:'Test'}]}}})}
let d,T,S,C,seq=0;function reset(){view=d=fresh();T=d.trips.t;S=T.stations[0];C=S.candidates[0]}
function op(t,data={}){applyOp(d,{trip:'t',who:'J',ts:++seq,t,...data})}
function pkg(ops,title='Test'){return {format:'womo-review-v1',id:'api-test',trip:'t',basis:AiReviews.basis(d,T),reviews:[{inbox:['i'],review:{id:'r',title:'Test',who:'C',ts:1,verdict:'lohnt',summary:'Test',facts:[],recommendation:'Test',sources:[{title:'Camping West',url:'https://example.org'}],options:[{k:'A',title,effect:'Test',ops}]}}],replies:[]}}
function imp(p){AiReviews.apply(d,p);T=d.trips.t}
function decide(){op('decide',{r:'r',k:'A'})}
