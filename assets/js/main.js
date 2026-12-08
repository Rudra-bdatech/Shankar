document.addEventListener('DOMContentLoaded', () => {
  // Mobile menu toggle
  const toggleBtn = document.querySelector('.menu-toggle');
  const navWrapper = document.querySelector('.nav-wrapper');
  if (toggleBtn && navWrapper) {
    toggleBtn.addEventListener('click', () => {
      const isOpen = navWrapper.classList.toggle('is-open');
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
    });
  }

  // Employer carousel (Home page)
  const track = document.querySelector('.employer-track');
  const prevBtn = document.querySelector('.carousel-prev');
  const nextBtn = document.querySelector('.carousel-next');
  if (track && prevBtn && nextBtn) {
    let index = 0;
    const slides = track.querySelectorAll('.employer-slide');
    const updateCarousel = () => {
      const isMobile = window.innerWidth <= 767;
      const visible = isMobile ? 2 : 3;
      const maxIndex = Math.max(0, slides.length - visible);
      index = Math.min(Math.max(0, index), maxIndex);
      const offset = -(index * (100 / visible));
      track.style.transform = `translateX(${offset}%)`;
    };
    prevBtn.addEventListener('click', () => { index--; updateCarousel(); });
    nextBtn.addEventListener('click', () => { index++; updateCarousel(); });
    window.addEventListener('resize', updateCarousel);
  }
});
