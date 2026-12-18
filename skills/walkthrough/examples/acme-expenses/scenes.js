// Script of the Acme Expenses walkthrough, in English and Spanish side by side.
// Each beat: id, say (what the voice reads: numbers and acronyms spelled out), text (the subtitle, when it
// differs from say) and act (what the browser does while the voice speaks). Reference: reference/scenes.md.
//
// The locators use the app's own dictionary (app/i18n.js), so the Spanish take clicks the Spanish labels
// without a second copy of the actions.
const I18N = require('./app/i18n.js');

module.exports = (lang) => {
  const t = I18N[lang];
  const T = (en, es) => (lang === 'es' ? es : en);
  const btn = (h, name) => h.page.getByRole('button', { name, exact: true }).first();
  const field = (h, name) => h.page.getByLabel(name, { exact: true });
  // Fields inside the open dialog: the list behind it has its own Category filter.
  const dlgField = (h, name) => h.page.getByRole('dialog').last().getByLabel(name, { exact: true });
  const card = (h, title) => h.page.locator('section.card').filter({ has: h.page.getByRole('heading', { name: title }) }).first();

  return [
    // ── Intro ────────────────────────────────────────────────────────────
    {
      id: 'b00',
      start: true,
      say: T(
        'Welcome to Acme Expenses. In this video, we follow one expense report, from the receipt in your pocket to the money back in your account.',
        'Bienvenidos a Acme Expenses. En este video seguimos un reporte de gastos, desde el recibo en tu bolsillo hasta el dinero de vuelta en tu cuenta.',
      ),
      act: async (h) => {
        await h.login('maya', 'reports');
        await h.card({ kicker: 'ACME EXPENSES', title: T('Expense report walkthrough', 'Recorrido de un reporte de gastos'),
          sub: T('From receipt to reimbursement', 'Del recibo al reembolso') }, true);
      },
    },
    {
      id: 'b01',
      say: T(
        'Every report moves through three steps: submitted, approved, and paid. Each step belongs to a different role, and the list shows how many reports wait at each one.',
        'Cada reporte pasa por tres pasos: enviado, aprobado y pagado. Cada paso le toca a un rol distinto, y la lista muestra cuántos reportes esperan en cada uno.',
      ),
      act: async (h) => {
        await h.uncard();
        await h.wait(500);
        for (const s of ['submitted', 'approved', 'paid']) await h.hover(h.page.locator(`[data-step="${s}"]`), 1100);
        await h.spot(h.page.locator('table'), 1800);
      },
    },

    // ── Step 1 · Employee ───────────────────────────────────────────────
    {
      id: 'b02',
      say: T(
        'Step one. Maya, from Sales, just came back from a client visit in Denver, and she submits her hotel bill.',
        'Paso uno. Maya, de Ventas, acaba de volver de una visita a un cliente en Denver, y envía la factura de su hotel.',
      ),
      text: T(
        'Step 1. Maya, from Sales, just came back from a client visit in Denver, and she submits her hotel bill.',
        'Paso 1. Maya, de Ventas, acaba de volver de una visita a un cliente en Denver, y envía la factura de su hotel.',
      ),
      act: async (h) => {
        await h.card({ kicker: T('STEP 1', 'PASO 1'), title: T('Submit', 'Enviar'), sub: T('Employee · Maya Chen', 'Empleada · Maya Chen') });
      },
    },
    {
      id: 'b03',
      say: T(
        'She clicks New report. In the form, she writes a short title for the trip, chooses the Travel category, and enters the name of the hotel where she stayed.',
        'Hace clic en Nuevo reporte. En el formulario escribe un título corto para el viaje, elige la categoría Viajes y escribe el nombre del hotel donde se quedó.',
      ),
      act: async (h) => {
        await h.uncard();
        await h.click(btn(h, '＋ ' + t['reports.new']));
        await h.wait(500);
        await h.type(dlgField(h, t['form.title']), T('Client visit — Denver', 'Visita a cliente — Denver'));
        await h.pick(dlgField(h, t['form.category']), 'travel');
        await h.type(dlgField(h, t['form.merchant']), 'Union Station Hotel');
      },
    },
    {
      id: 'b04',
      say: T(
        'She enters the amount, four hundred eighty-six dollars and twenty cents, and attaches the receipt. The policy check confirms that the report is within the travel limit.',
        'Escribe el monto, cuatrocientos ochenta y seis dólares con veinte, y adjunta el recibo. La revisión de la política confirma que el reporte está dentro del límite de viajes.',
      ),
      text: T(
        'She enters the amount, $486.20, and attaches the receipt. The policy check confirms that the report is within the travel limit.',
        'Escribe el monto, 486,20 dólares, y adjunta el recibo. La revisión de la política confirma que el reporte está dentro del límite de viajes.',
      ),
      act: async (h) => {
        await h.type(dlgField(h, t['form.amount']), T('486.20', '486,20'));
        await h.click(btn(h, t['form.attach']));
        await h.spot(h.page.locator('.policy'), 2600);
      },
    },
    {
      id: 'b05',
      say: T(
        'She submits it. The report opens with its progress, and tells everyone exactly who has to act next.',
        'Lo envía. El reporte se abre con su avance, y le dice a todos exactamente a quién le toca actuar.',
      ),
      act: async (h) => {
        await h.click(btn(h, t['form.submit']));
        await h.toast();
        h.state.id = (h.page.url().match(/reports\/([\w-]+)/) || [])[1];
        await h.spot(h.page.locator('.next'), 2600);
      },
    },

    // ── Step 2 · Manager ────────────────────────────────────────────────
    {
      id: 'b06',
      say: T(
        'Step two. Omar, her manager, opens the list of reports that are waiting for him.',
        'Paso dos. Omar, su gerente, abre la lista de reportes que esperan por él.',
      ),
      text: T(
        'Step 2. Omar, her manager, opens the list of reports that are waiting for him.',
        'Paso 2. Omar, su gerente, abre la lista de reportes que esperan por él.',
      ),
      act: async (h) => {
        await h.card({ kicker: T('STEP 2', 'PASO 2'), title: T('Approve', 'Aprobar'), sub: T('Manager · Omar Haddad', 'Gerente · Omar Haddad') });
        await h.login('omar', 'reports');
      },
    },
    {
      id: 'b07',
      say: T(
        "He switches to the reports waiting for him. Maya's is at the top, so he opens it.",
        'Cambia a los reportes que esperan por él. El de Maya está arriba, así que lo abre.',
      ),
      act: async (h) => {
        await h.uncard();
        await h.click(h.page.getByRole('tab', { name: new RegExp(t['tab.waiting']) }));
        await h.wait(400);
        await h.click(h.page.getByRole('link', { name: T('Client visit — Denver', 'Visita a cliente — Denver') }));
        await h.wait(600);
      },
    },
    {
      id: 'b08',
      say: T(
        'He checks the merchant, the date and the receipt, leaves a short comment so that the decision stays on the record, and approves it.',
        'Revisa el comercio, la fecha y el recibo, deja un comentario corto para que la decisión quede registrada en el historial, y lo aprueba.',
      ),
      act: async (h) => {
        await h.spot(card(h, t['detail.details']).locator('dl'), 2000);
        await h.type(field(h, t['action.comment']), T('Matches the Denver client visit.', 'Coincide con la visita al cliente en Denver.'));
        await h.click(btn(h, t['action.approve']));
        await h.toast();
      },
    },

    // ── Step 3 · Finance ────────────────────────────────────────────────
    {
      id: 'b09',
      say: T(
        'Step three. Lena, in Finance, pays the reports that are already approved.',
        'Paso tres. Lena, de Finanzas, paga los reportes que ya están aprobados.',
      ),
      text: T(
        'Step 3. Lena, in Finance, pays the reports that are already approved.',
        'Paso 3. Lena, de Finanzas, paga los reportes que ya están aprobados.',
      ),
      act: async (h) => {
        await h.card({ kicker: T('STEP 3', 'PASO 3'), title: T('Reimburse', 'Reembolsar'), sub: T('Finance · Lena Park', 'Finanzas · Lena Park') });
        await h.login('lena', 'reports/' + (h.state.id || 'R-1042'));
      },
    },
    {
      id: 'b10',
      say: T(
        'She chooses a bank transfer, and marks the report as paid.',
        'Elige una transferencia bancaria, y marca el reporte como pagado.',
      ),
      act: async (h) => {
        await h.uncard();
        await h.pick(field(h, t['action.method']), 'bank');
        await h.click(btn(h, t['action.markpaid']));
        await h.toast();
      },
    },
    {
      id: 'b11',
      say: T(
        'The history keeps every step: who did it, when, and what they wrote. Nothing gets lost in an email thread.',
        'El historial guarda cada paso: quién lo hizo, cuándo y qué escribió. Nada se pierde en un hilo de correos.',
      ),
      act: async (h) => {
        await h.spot(card(h, t['detail.history']), 3200);
        await h.spot(h.page.locator('.progress'), 1800);
      },
    },

    // ── Closing ─────────────────────────────────────────────────────────
    {
      id: 'b12',
      say: T(
        "That's the whole trip of an expense report in Acme Expenses: three roles, one place, and no paperwork.",
        'Ese es el viaje completo de un reporte de gastos en Acme Expenses: tres roles, un solo lugar y nada de papeleo.',
      ),
      tail: 1200,
      act: async (h) => {
        await h.card({ kicker: 'ACME EXPENSES', title: T('From receipt to reimbursement', 'Del recibo al reembolso'),
          sub: T('Three roles · one place · no paperwork', 'Tres roles · un solo lugar · sin papeleo') });
      },
    },
  ];
};
