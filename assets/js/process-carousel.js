
        (function(){
          var slides=document.querySelectorAll('.hpc-slide');
          var dots=document.querySelectorAll('.hpc-dot');
          var cur=0,timer;
          function show(i){
            slides[cur].style.display='none';
            dots[cur].classList.remove('hpc-on');
            cur=i;
            slides[cur].style.display='block';
            slides[cur].classList.remove('hpc-fade-in');
            void slides[cur].offsetWidth;
            slides[cur].classList.add('hpc-fade-in');
            dots[cur].classList.add('hpc-on');
          }
          window.hpcGo=function(i){show(i);clearInterval(timer);timer=setInterval(next,3800);};
          function next(){show((cur+1)%slides.length);}
          timer=setInterval(next,3800);
        })();
        