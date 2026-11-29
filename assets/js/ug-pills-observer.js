(function(){
  var pills = document.querySelectorAll('.cpill');
  if(!pills.length) return;
  var obs = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if(e.isIntersecting){
        e.target.style.animationPlayState = 'running';
      }
    });
  },{threshold:0.1});
  pills.forEach(function(p){
    p.style.animationPlayState = 'paused';
    obs.observe(p);
  });
})();
