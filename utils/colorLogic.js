export const getTaskColor = (startDate, requiredTime, status, deadline) => {
  // Completed tasks are dark green
  if (status === 'Completed') return 'rgb(6, 95, 70)'; // Emerald 800

  // If not started (Todo), show Dark Slate
  if (status === 'Todo') return 'rgb(30, 41, 59)';

  const now = Date.now();

  // Resolve start time
  const hasStart = !!startDate;
  const startTs = hasStart ? new Date(startDate).getTime() : null;

  // Resolve initial duration in milliseconds
  let initialMs = null;
  if (requiredTime && Number(requiredTime) > 0) {
    initialMs = Number(requiredTime) * 60 * 1000; // minutes -> ms
  } else if (hasStart && deadline) {
    const dl = new Date(deadline).getTime();
    initialMs = Math.max(0, dl - startTs);
  }

  // If we don't have enough data to compute progress, show neutral Dark Slate
  if (!hasStart || !initialMs || initialMs <= 0) return 'rgb(30, 41, 59)';

  const passed = Math.max(0, now - startTs);
  let progress = passed / initialMs;
  if (!isFinite(progress) || progress < 0) progress = 0;
  if (progress > 1) progress = 1;

  // Transition from Dark Slate (30, 41, 59) to Dark Red (153, 27, 27) as time passes.
  const Rr = Math.round(30 + (123 * progress));
  const Rg = Math.round(41 - (14 * progress));
  const Rb = Math.round(59 - (32 * progress));

  return `rgb(${Rr}, ${Rg}, ${Rb})`;
};

export const getPriorityColor = (priority) => {
  switch (priority) {
    case 'High':
      return '#EF4444'; // Red 500
    case 'Medium':
      return '#F59E0B'; // Amber 500
    case 'Low':
      return '#3B82F6'; // Blue 500
    default:
      return 'transparent';
  }
};
