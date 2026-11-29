
function togglePromiseColl(hdr){
  var body = hdr.closest('.promise-text').querySelector('.promise-coll-body');
  if(!body)return;
  var isOpen = body.classList.contains('open');
  if(isOpen){
    body.classList.remove('open');
    hdr.classList.remove('open');
  } else {
    body.classList.add('open');
    hdr.classList.add('open');
  }
}
