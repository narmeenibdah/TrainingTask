import logo from '../../assets/images/brand/glowspace.svg';
import treatment from '../../assets/images/marketing/studio.jpg';

document.querySelector('.auth-header').innerHTML = `<a href="../index.html" class="auth-brand">
  <img src="${logo}" alt="" class="size-10"> <span>GlowSpace</span></a>
  <a href="../index.html" class="auth-link">Back to website</a>`;

document.querySelector('.auth-editorial').innerHTML = `<div class="auth-art">
  <img src="${treatment}" alt="An esthetician caring for a client in a treatment studio">
  <div class="auth-art-copy"><p class="auth-kicker !text-soft-pink">GlowSpace workspace</p>
  <p class="mt-2 font-display text-3xl leading-tight lg:text-4xl">More room for the work you love.</p></div>
</div>`;

const notice = document.createElement('p');
notice.className = 'auth-disclosure';
notice.textContent = 'Frontend demo. Use fictional details and never enter a real password.';
document.querySelector('.auth-card').after(notice);
