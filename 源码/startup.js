// All mode modules must be ready before restoring an offline match.
if(location.hash==='#adventure'){
  Adventure.open();
} else if (location.hash === '#arena') {
  Season.resume();
  if(isMatch())panel('pause');
} else if (location.hash === '#tavern') {
  BGView.enter();
} else {
  page('home');
}
