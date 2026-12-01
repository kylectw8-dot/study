(function(){
"use strict";
var D=window.CLOZE,$=function(id){return document.getElementById(id)};
var P=null,idx=0,blanks=[],sel=-1,checked=false,locked={};
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function zhOn(){return $("zhToggle").checked}
function applyZh(){document.body.classList.toggle("hidezh",!zhOn());document.body.classList.toggle("hard",!!(P&&P.x&&P.x.length))}
$("zhToggle").addEventListener("change",applyZh);

document.querySelectorAll("[data-p]").forEach(function(b){b.addEventListener("click",function(){start(+b.getAttribute("data-p"))})});

function start(i){
  idx=i;P=D.passages[i];checked=false;locked={};sel=-1;
  blanks=[];
  P.segs.forEach(function(s){if(typeof s!=="string")blanks.push({w:s.w,c:s.c,v:null})});
  $("ptitle").textContent=P.t;
  var box=$("passage");box.innerHTML="";var n=0;
  P.segs.forEach(function(s){
    if(typeof s==="string"){var sp=document.createElement("span");sp.innerHTML=s;box.appendChild(sp);return}
    var k=n++;var b=el("button","blank");b.type="button";b.dataset.k=k;
    b.addEventListener("click",function(){tapBlank(k)});box.appendChild(b);blanks[k].el=b;
  });
  var bank=$("bank");bank.innerHTML="";
  shuffle(blanks.map(function(x){return x.w}).concat(P.x||[])).forEach(function(w){
    var c=el("button","chip");c.type="button";c.dataset.w=w;c.appendChild(document.createTextNode(w));
    var z=el("small",null,D.zh[w]||"");c.appendChild(z);
    c.addEventListener("click",function(){tapWord(w)});bank.appendChild(c);
  });
  $("result").classList.add("hidden");$("result").innerHTML="";
  $("start").classList.add("hidden");$("play").classList.remove("hidden");$("bankBox").classList.remove("hidden");
  applyZh();select(firstEmpty());render();window.scrollTo(0,0);
}
function firstEmpty(from){
  from=from||0;
  for(var i=0;i<blanks.length;i++){var k=(from+i)%blanks.length;if(!blanks[k].v&&!locked[k])return k}
  return -1;
}
function select(k){sel=k;render()}
function tapBlank(k){
  if(locked[k])return;
  if(blanks[k].v){blanks[k].v=null;blanks[k].el.classList.remove("no")}
  select(k);
}
function tapWord(w){
  if(blanks.some(function(b){return b.v===w}))return;
  var k=sel>=0&&!blanks[sel].v&&!locked[sel]?sel:firstEmpty();
  if(k<0)return;
  blanks[k].v=w;blanks[k].el.classList.remove("no");
  select(firstEmpty(k+1));
}
function render(){
  var used={};
  blanks.forEach(function(b,k){
    if(b.v)used[b.v]=1;
    var e=b.el;e.innerHTML="";
    e.appendChild(el("span","n","("+(k+1)+")"));
    e.appendChild(document.createTextNode(b.v||" ".repeat(8)));
    e.classList.toggle("filled",!!b.v);
    e.classList.toggle("sel",k===sel);
    e.setAttribute("aria-label","Blank "+(k+1)+(b.v?": "+b.v:": empty"));
  });
  document.querySelectorAll(".chip").forEach(function(c){
    var u=!!used[c.dataset.w];c.classList.toggle("used",u);c.disabled=u;
  });
  var left=blanks.filter(function(b){return !b.v}).length;
  $("left").textContent=left?left+" blank"+(left>1?"s":"")+" left":"All filled ✅";
  $("checkBtn").disabled=left>0;
}
$("checkBtn").addEventListener("click",function(){
  var right=0,wrong=[];
  blanks.forEach(function(b,k){
    var ok=b.v===b.w;
    b.el.classList.toggle("ok",ok);b.el.classList.toggle("no",!ok);
    if(ok){right++;locked[k]=1}else wrong.push(k);
  });
  sel=-1;render();
  var r=$("result");r.innerHTML="";r.classList.remove("hidden");
  var total=blanks.length;
  r.appendChild(el("div","score",right+" / "+total));
  var stars=right===total?"⭐⭐⭐":right>=total*0.7?"⭐⭐":"⭐";
  r.appendChild(el("div","stars",stars));
  r.appendChild(el("p",null,right===total?"Perfect! Every word is in the right place. 🎉":"Good try! Look at the red blanks. Read the clue, then fix them."));
  wrong.forEach(function(k){
    var b=blanks[k],f=el("div","fix");
    f.appendChild(el("b",null,"("+(k+1)+") "));
    f.appendChild(document.createTextNode("You put “"+b.v+"”. Clue: "+b.c+"."));
    r.appendChild(f);
  });
  var row=el("div","row");
  if(wrong.length){
    var fx=el("button","btn",'Fix my wrong ones');fx.type="button";
    fx.addEventListener("click",function(){
      wrong.forEach(function(k){blanks[k].v=null;blanks[k].el.classList.remove("no")});
      r.classList.add("hidden");select(firstEmpty());
      blanks[wrong[0]].el.scrollIntoView({block:"center",behavior:"smooth"});
    });row.appendChild(fx);
    var sh=el("button","btn alt","Show the answers");sh.type="button";
    sh.addEventListener("click",function(){
      wrong.forEach(function(k){blanks[k].v=blanks[k].w;locked[k]=1;blanks[k].el.classList.remove("no")});
      render();blanks.forEach(function(b){b.el.classList.add("ok")});
      r.querySelectorAll(".fix").forEach(function(f,i){var b=blanks[wrong[i]];f.appendChild(el("div",null,"Answer: "+b.w+(zhOn()&&D.zh[b.w]?"  "+D.zh[b.w]:"")))});
      sh.remove();fx.remove();
    });row.appendChild(sh);
  }
  if(idx+1<D.passages.length){var nx=el("button","btn"+(wrong.length?" alt":""),"Next passage →");nx.type="button";nx.addEventListener("click",function(){start(idx+1)});row.appendChild(nx)}
  var ag=el("button","btn alt","Start this passage again");ag.type="button";ag.addEventListener("click",function(){start(idx)});row.appendChild(ag);
  var hm=el("button","btn alt","Choose another passage");hm.type="button";hm.addEventListener("click",function(){$("play").classList.add("hidden");$("start").classList.remove("hidden");window.scrollTo(0,0)});row.appendChild(hm);
  r.appendChild(row);
  r.scrollIntoView({block:"start",behavior:"smooth"});
});
$("speakBtn").addEventListener("click",function(){
  if(!("speechSynthesis" in window))return;
  speechSynthesis.cancel();
  var t=P.segs.map(function(s){if(typeof s==="string")return s;var b=blanks.find(function(x){return x.w===s.w});return b&&b.v?b.v:" blank "}).join("").replace(/<br\s*\/?>/g,". ").replace(/<[^>]+>/g," ");
  var u=new SpeechSynthesisUtterance(t);u.lang="en-GB";u.rate=0.85;speechSynthesis.speak(u);
});
})();
