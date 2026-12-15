const searchInput=document.getElementById('searchInput');
const filterButtons=[...document.querySelectorAll('.filter-button')];
const productGrid=document.getElementById('productGrid');
const noResults=document.getElementById('noResults');
const catalogStatus=document.getElementById('catalogStatus');
const vendors={"rumah-oma":"Rumah OMA","kim-nina":"KIM NINA","mak-rita-tenun":"MAK RITA TENUN","sagu-kite":"SAGU KITE OLEH OLEH"};
const phone={"rumah-oma":"6281270486434","kim-nina":"628216197504","mak-rita-tenun":"6282287740039","sagu-kite":"6282268342848"};
let activeFilter='all';
function cardTemplate(p){
 const message=encodeURIComponent(`Halo ${vendors[p.vendor]}, saya ingin bertanya tentang ${p.name}.`);
 return `<article class="product-card" data-vendor="${p.vendor}"><div class="product-image"><img src="${p.image}" alt="${p.name}" loading="lazy"><span class="product-tag">${p.tag}</span></div><div class="product-info"><p class="product-vendor">${vendors[p.vendor]}</p><h3>${p.name}</h3><p>${p.description}</p>${p.weight?`<p class="product-weight">Isi bersih: ${p.weight}</p>`:''}<div class="product-footer"><strong>Rp${p.price}<small>${p.unit}</small></strong><a href="https://wa.me/${phone[p.vendor]}?text=${message}" target="_blank" rel="noopener">Tanya produk ↗</a></div></div></article>`;
}
function updateCatalog(){
 const query=searchInput.value.trim().toLocaleLowerCase('id');
 const filtered=window.PRODUCTS.filter(p=>{
  const matchesFilter=activeFilter==='all'||p.vendor===activeFilter;
  const text=`${p.name} ${p.description} ${p.tag} ${vendors[p.vendor]}`.toLocaleLowerCase('id');
  return matchesFilter&&text.includes(query);
 });
 productGrid.innerHTML=filtered.map(cardTemplate).join('');
 noResults.hidden=filtered.length!==0;
 catalogStatus.textContent=`Menampilkan ${filtered.length} dari ${window.PRODUCTS.length} produk.`;
}
searchInput.addEventListener('input',updateCatalog);
filterButtons.forEach(button=>button.addEventListener('click',()=>{activeFilter=button.dataset.filter;filterButtons.forEach(item=>item.classList.toggle('active',item===button));updateCatalog();}));
const menuToggle=document.getElementById('menuToggle');const nav=document.getElementById('mainNav');
menuToggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');menuToggle.setAttribute('aria-expanded',String(open));});
nav.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>{nav.classList.remove('open');menuToggle.setAttribute('aria-expanded','false');}));
const backTop=document.getElementById('backTop');window.addEventListener('scroll',()=>backTop.classList.toggle('show',window.scrollY>450));backTop.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
document.getElementById('year').textContent=new Date().getFullYear();updateCatalog();
