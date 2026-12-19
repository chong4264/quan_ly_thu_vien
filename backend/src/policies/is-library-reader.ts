export default (context: { state: { user?: { role?: { type?: string } } } }) => {
  return ['authenticated', 'reader'].includes(context.state.user?.role?.type ?? '');
};
