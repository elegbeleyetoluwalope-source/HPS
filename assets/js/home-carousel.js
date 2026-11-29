
        (function(){
          var cards=Array.from(document.querySelectorAll('#hps-sc .hsc-card'));
          var dots=Array.from(document.querySelectorAll('#hps-sc-dots .hsc-dot'));
          var cls=['hsc-top','hsc-b1','hsc-b2','hsc-b3'];
          var cur=0,n=cards.length,timer;
          function setPos(top){
            cards.forEach(function(c,i){
              ['hsc-top','hsc-b1','hsc-b2','hsc-b3','hsc-exit'].forEach(function(cl){c.classList.remove(cl);});
              c.classList.add(cls[(i-top+n)%n]||'hsc-b3');
            });
            dots.forEach(function(d,i){d.classList.toggle('hsc-active',i===top);});
          }
          function advance(){
            cards[cur].classList.add('hsc-exit');
            cards[cur].classList.remove('hsc-top');
            var ex=cards[cur];
            cur=(cur+1)%n;
            setPos(cur);
            setTimeout(function(){ex.classList.remove('hsc-exit');},480);
          }
          function go(){advance();clearInterval(timer);timer=setInterval(advance,3200);}
          setPos(0);
          timer=setInterval(advance,3200);
          var el=document.getElementById('hps-sc');
          el.addEventListener('click',go);
          el.addEventListener('keydown',function(e){if(e.key===' '||e.key==='Enter'){e.preventDefault();go();}});
        })();
        