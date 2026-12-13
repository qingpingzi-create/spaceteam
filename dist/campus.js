(() => {
 'use strict';
 const base = document.currentScript.src;
 const photos = [
  ['entrance', '理学院与正门', 'College_of_Science_Building_of_Southern_University_of_Science_and_Technology_202205.jpg'],
  ['stone', '校名石', 'Name_Stone_of_SUSTech.jpg'],
  ['sports', '风雨操场', 'Aerial_image_of_the_sports_center_of_SUSTech.jpg'],
  ['lake', '湖畔生活区', 'Lakeside_living_area_of_SUSTech_in_the_dusk.jpg']
 ].map(([id, name, source]) => ({ id, name, url: new URL(`campus/${id}.jpg`, base).href,
  source: `https://commons.wikimedia.org/wiki/File:${source}` }));
 const img = (photo, alt = '', className = '') => `<img class="${className}" src="${photo.url}" alt="${alt}" draggable="false">`;
 const gallery = () => photos.map(photo => `<figure>${img(photo, photo.name)}<figcaption>${photo.name}</figcaption></figure>`).join('');
 const credits = () => photos.map(photo => `<li><a href="${photo.source}" target="_blank" rel="noopener noreferrer">${photo.name}原图</a> · Sparktour</li>`).join('');
 let decoded;
 function preload() {
  if (!decoded) decoded = Promise.all(photos.map(async photo => {
   const image = new Image(); image.src = photo.url;
   await image.decode();
   return image;
  })).catch(error => { decoded = null; throw error; });
  return decoded;
 }
 function plan(kinds, round, shuffle) {
  const balanced = shuffle(Array.from({ length: kinds.length }, (_, i) => photos[i % photos.length]));
  return kinds.map((kind, i) => {
   const target = balanced[i];
   const shown = kind === 'go' ? target : shuffle(photos.filter(photo => photo !== target))[0];
   return { target: round === 2 ? target : null, shown };
  });
 }
 window.SpaceCrewCampus = { img, gallery, credits, preload, plan, titles: ['校园快拍', '地标辨认'] };
})();
