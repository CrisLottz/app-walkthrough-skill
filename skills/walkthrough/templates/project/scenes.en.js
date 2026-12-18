// Script: one beat per sentence or two. Reference: reference/scenes.md of the walkthrough skill.
module.exports = [
  {
    id: 'b00',
    start: true,
    say: 'Welcome to My App. In this video, we follow one order from the moment it is created until it is delivered.',
    act: async (h) => {
      await h.login('admin', 'home');
      await h.card({ kicker: 'MY APP', title: 'Order walkthrough', sub: 'From new order to delivery' }, true);
    },
  },
  {
    id: 'b01',
    say: 'Everything starts on the orders page. Each card shows how many orders wait at each step.',
    act: async (h) => {
      await h.uncard();
      await h.go('orders');
      await h.spot(h.page.getByRole('heading', { name: 'Orders', exact: true }), 2000);
    },
  },
  {
    id: 'b02',
    say: 'Step one. The sales team creates the order.',
    text: 'Step 1. The sales team creates the order.',
    act: async (h) => {
      await h.card({ kicker: 'STEP 1', title: 'New order', sub: 'Sales · Alex Kim' });
      await h.login('alex', 'orders');
    },
  },
  {
    id: 'b03',
    say: 'Alex clicks New order, and enters the customer.',
    act: async (h) => {
      await h.uncard();
      await h.click(h.page.getByRole('button', { name: 'New order', exact: true }));
      await h.type(h.page.getByRole('dialog').last().getByLabel('Customer', { exact: true }), 'Blue Harbor Co.');
    },
  },
];
