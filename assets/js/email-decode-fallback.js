
/* Cloudflare email decode stub (safe inline fallback) */
if(typeof window.__cfDecodeEmail === 'undefined'){window.__cfDecodeEmail=function(c){var a='',b=parseInt(c.substr(0,2),16);for(var i=2;i<c.length;i+=2){a+=String.fromCharCode(parseInt(c.substr(i,2),16)^b);}return a;};}
