// Shared image compressor for the admin page (same logic as the homepage copy).
function compressImageFile(file, maxDim, quality) {
  // Shrinks images so they never fill storage. Re-encodes when the picture is
  // large in pixels OR large in bytes (a small-dimension PNG can still be MBs).
  // Non-images (PDFs etc.) and any failure fall back to the original file.
  return new Promise(function (resolve) {
    if (!file || !file.type || file.type.indexOf('image/') !== 0) {
      resolve(file);
      return;
    }
    var img = new Image();
    var objectUrl = URL.createObjectURL(file);
    img.onload = function () {
      try {
        var w = img.width, h = img.height;
        var smallDims = (w <= maxDim && h <= maxDim);
        if (smallDims && file.size <= 400 * 1024) {
          URL.revokeObjectURL(objectUrl);
          resolve(file); // already small in pixels and bytes, leave it alone
          return;
        }
        var scale = Math.min(1, maxDim / w, maxDim / h);
        var newW = Math.max(1, Math.round(w * scale));
        var newH = Math.max(1, Math.round(h * scale));
        var canvas = document.createElement('canvas');
        canvas.width = newW;
        canvas.height = newH;
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff'; // PNG transparency would turn black in a JPEG
        ctx.fillRect(0, 0, newW, newH);
        ctx.drawImage(img, 0, 0, newW, newH);
        canvas.toBlob(function (blob) {
          URL.revokeObjectURL(objectUrl);
          if (!blob || (smallDims && blob.size >= file.size)) { resolve(file); return; }
          var newName = file.name.replace(/\.(png|jpg|jpeg|webp|gif)$/i, '') + '.jpg';
          resolve(new File([blob], newName, { type: 'image/jpeg' }));
        }, 'image/jpeg', quality);
      } catch (e) {
        URL.revokeObjectURL(objectUrl);
        resolve(file); // any failure -> fall back to original file, never block the upload
      }
    };
    img.onerror = function () {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}
