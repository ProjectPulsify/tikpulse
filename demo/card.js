'use strict';
// One reward card, drawn the same way on the stream and in the settings page.
function rewardCard(reward, size) {
  const card = document.createElement('div');
  card.className = `card c-${reward.colour}`;
  card.style.width = card.style.height = `${size}px`;
  card.style.setProperty('--u', `${size / 100}px`);
  for (const line of [reward.big, reward.small]) {
    if (!line.trim()) continue;
    const el = document.createElement('span');
    el.textContent = line;
    // Short words are big, long ones shrink until they fit the card
    el.style.fontSize = `${size * Math.min(reward.big.trim() && reward.small.trim() ? 0.27 : 0.3, 1.16 / Math.max(1, [...line].length))}px`;
    card.append(el);
  }
  return card;
}
