(() => {
  'use strict';
  const base = '/primeiro-contrato';
  const storage = 'baxhen-primeiro-contrato-management-v1';
  const labels = { 'cv-review': 'Revisão do CV por e-mail', 'voice-app': 'Aplicação de registo por voz' };
  const validToken = value => typeof value === 'string' && /^[a-f0-9]{48}$/.test(value);
  const node = (tag, text, attrs = {}) => {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, value));
    return element;
  };
  function receipts() {
    try { const values = JSON.parse(localStorage.getItem(storage) || '[]'); return Array.isArray(values) ? values.filter(v => v && Object.hasOwn(labels, v.interest) && validToken(v.token)) : []; }
    catch { return []; }
  }
  function saveReceipt(value) { try { localStorage.setItem(storage, JSON.stringify([...receipts().filter(v => v.token !== value.token), value])); } catch {} }
  function forget(token) { try { localStorage.setItem(storage, JSON.stringify(receipts().filter(v => v.token !== token))); } catch {} }
  async function post(action, body) {
    const response = await fetch(`${base}/api/${action}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || 'Não foi possível concluir o pedido. Tenta novamente.');
    return result;
  }
  document.querySelectorAll('.waitlist-form[data-interest]').forEach(form => {
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = false;
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled) return;
      const error = form.querySelector('[data-form-error]');
      error.textContent = '';
      if (!form.querySelector('[name="consent"]').checked) { error.textContent = 'Autoriza o contacto para esta lista antes de continuar.'; form.querySelector('[name="consent"]').focus(); return; }
      if (!form.reportValidity()) return;
      const data = new FormData(form), interest = form.dataset.interest;
      submit.disabled = true;
      form.setAttribute('aria-busy', 'true');
      const originalLabel = submit.textContent;
      submit.textContent = 'A guardar…';
      try {
        const result = await post('waitlist', { email: data.get('email'), stage: data.get('stage'), course: data.get('course'), focus: data.get('focus'), website: data.get('website'), consent: true, interest, source: location.pathname });
        const box = node('div', '', { class: 'success-box', role: 'status' });
        const heading = node('h3', 'Obrigado pelo teu interesse.', { tabindex: '-1' });
        box.append(heading, node('p', `O contacto ficou registado na lista ${labels[interest]}. Se já tinhas feito a inscrição, mantemos o registo anterior.`), node('p', 'Esta inscrição não inicia uma revisão, não cria uma conta na aplicação e não implica pagamento. Nesta fase não é enviado um e-mail automático.'));
        if (validToken(result.manageToken)) {
          const token = result.manageToken;
          saveReceipt({ interest, token });
          const paragraph = node('p', 'Guarda a ');
          paragraph.append(node('a', 'ligação de gestão da tua inscrição', { class: 'text-link', href: `${base}/privacidade#chave=${token}` }), document.createTextNode('. Permite remover o interesse noutro navegador. Não partilhes esta ligação.'));
          const remove = node('button', 'Remover esta inscrição', { type: 'button', 'data-slot': 'button', class: submit.className });
          const removalStatus = node('p', '', { role: 'alert' });
          remove.addEventListener('click', async () => {
            remove.disabled = true;
            try { await post('remove', { token }); forget(token); box.replaceChildren(node('h3', 'Interesse removido.'), node('p', 'A inscrição nesta lista foi eliminada. Os guias e downloads continuam disponíveis.')); }
            catch (e) { removalStatus.textContent = e.message; remove.disabled = false; }
          });
          box.append(paragraph, remove, removalStatus);
        } else {
          box.append(node('p', 'Se já estavas inscrito, utiliza a ligação de gestão que guardaste antes. Se a perdeste, contacta baxhentech@gmail.com.'));
        }
        box.append(node('a', 'Explorar os materiais gratuitos', { class: 'text-link', href: `${base}#modelos` }));
        form.replaceWith(box);
        heading.focus();
      } catch (e) { error.textContent = e.message || 'Não foi possível ligar ao site. Tenta novamente.'; }
      finally { submit.disabled = false; submit.textContent = originalLabel; form.removeAttribute('aria-busy'); }
    });
  });
  const manage = document.querySelector('[data-manage-interests]');
  if (manage) {
    let items = receipts();
    const url = new URL(location.href);
    const shared = new URLSearchParams(url.hash.slice(1)).get('chave') || url.searchParams.get('chave');
    if (validToken(shared)) {
      const existing = items.find(v => v.token === shared);
      if (existing) existing.shared = true; else items.push({ interest: 'cv-review', token: shared, shared: true });
      url.searchParams.delete('chave');
      history.replaceState(null, '', url.pathname + url.search + '#gerir');
    }
    const status = node('p', '', { role: 'status', class: 'small-note' });
    function render() {
      manage.replaceChildren(node('p', 'Este navegador pode guardar uma chave de gestão quando fazes uma nova inscrição. Também podes abrir a ligação de gestão que guardaste ao concluir a inscrição.'));
      if (!items.length) manage.append(node('p', 'Não há chaves de gestão guardadas neste navegador. Se perdeste a ligação de gestão, contacta baxhentech@gmail.com.', { class: 'small-note' }));
      const list = node('div', '', { class: 'manage-list' });
      items.forEach(item => {
        const row = node('div', '', { class: 'manage-row' });
        const remove = node('button', 'Remover inscrição', { type: 'button', 'data-slot': 'button', class: 'rounded-md border px-4 py-2 text-sm' });
        row.append(node('span', item.shared ? 'Inscrição da ligação de gestão' : labels[item.interest]), remove);
        remove.addEventListener('click', async () => {
          remove.disabled = true;
          status.textContent = '';
          try { await post('remove', { token: item.token }); forget(item.token); items = items.filter(v => v.token !== item.token); status.textContent = 'A inscrição foi removida.'; render(); }
          catch (e) { status.textContent = e.message; remove.disabled = false; }
        });
        list.append(row);
      });
      manage.append(list, status);
    }
    render();
  }
  const builder = document.querySelector('.builder');
  if (builder) {
    const keys = ['name', 'contact', 'profile', 'education', 'projects', 'skills'];
    const fields = Object.fromEntries(keys.map(key => [key, document.getElementById(`cv-${key}`)]));
    const sheet = builder.querySelector('.cv-sheet');
    const sectionParagraphs = sheet.querySelectorAll(':scope > section > p');
    const original = Object.fromEntries(keys.map((key, index) => [key, index < 2 ? sheet.querySelector(index ? '.cv-contact' : '.cv-name').textContent : sectionParagraphs[index - 2].textContent]));
    const notice = builder.querySelector('[role="status"]');
    const buttons = builder.querySelectorAll('[data-cv-action]');
    function update() {
      keys.forEach((key, index) => {
        const value = fields[key].value;
        const target = index < 2 ? sheet.querySelector(index ? '.cv-contact' : '.cv-name') : sectionParagraphs[index - 2];
        target.textContent = value || original[key];
        if (index) (index < 2 ? target : target.parentElement).dataset.empty = String(!value.trim());
      });
      buttons.forEach(button => { button.disabled = !keys.some(key => fields[key].value.trim()); });
    }
    keys.forEach(key => fields[key].addEventListener('input', update));
    buttons.forEach(button => button.addEventListener('click', () => {
      if (button.dataset.cvAction === 'print') {
        if (!fields.name.value.trim()) { notice.textContent = 'Preenche o teu nome antes de imprimir o CV.'; fields.name.focus(); return; }
        document.body.classList.add('printing-cv');
        window.addEventListener('afterprint', () => document.body.classList.remove('printing-cv'), { once: true });
        window.print();
      } else if (button.dataset.cvAction === 'download') {
        const headings = { profile: 'PERFIL E OBJETIVO', education: 'FORMAÇÃO', projects: 'PROJETOS E EXPERIÊNCIA', skills: 'COMPETÊNCIAS E IDIOMAS' };
        const content = keys.filter(key => fields[key].value.trim()).map(key => (headings[key] ? headings[key] + '\n' : '') + fields[key].value.trim()).join('\n\n');
        const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
        const link = node('a', '', { href: url, download: 'rascunho-curriculo.txt' });
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        notice.textContent = 'Rascunho descarregado. Confirma o ficheiro antes de fechar a página.';
      } else if (window.confirm('Limpar o rascunho? O conteúdo que não descarregaste será perdido.')) {
        keys.forEach(key => { fields[key].value = ''; }); update(); notice.textContent = 'Rascunho limpo.';
      }
    }));
    update();
  }
})();
