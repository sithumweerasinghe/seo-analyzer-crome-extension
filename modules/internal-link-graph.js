// modules/internal-link-graph.js — Visual internal link graph using Canvas
export function renderLinkGraph(container, data) {
  const links = data.links || [];
  const origin = data.origin || '';
  const internal = links.filter(l => l.isInternal && !l.isMailto && !l.isTel);

  // Build unique paths
  const pathSet = new Set(['/']);
  try { pathSet.add(new URL(data.url).pathname); } catch {}
  internal.forEach(l => {
    try { pathSet.add(new URL(l.href).pathname.slice(0,40)); } catch {}
  });
  const paths = [...pathSet].slice(0, 20);

  container.innerHTML = `
    <div class="card">
      <div class="card-title"><span class="dot"></span>Internal Link Graph (${internal.length} links)</div>
      <canvas id="link-graph-canvas" width="340" height="280"></canvas>
    </div>

    <div class="card">
      <div class="card-title"><span class="dot"></span>Link Distribution</div>
      ${paths.map(path => {
        const count = internal.filter(l => {
          try { return new URL(l.href).pathname.startsWith(path === '/' ? '/' : path); } catch { return false; }
        }).length;
        return `
          <div class="keyword-row">
            <span class="keyword-word" style="font-family:monospace;font-size:11px">${path.slice(0,35)}</span>
            <div class="keyword-bar-wrap">${count > 0 ? `<div class="prog-bar"><div class="prog-fill" style="width:${Math.min(100,(count/internal.length)*100*3)}%;background:var(--green)"></div></div>` : ''}</div>
            <span class="keyword-count">${count}</span>
          </div>`;
      }).join('')}
    </div>

    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>Internal Linking Tips</div>
      ${[
        { icon: '🔗', tip: 'Link from high-authority pages to pages you want to rank — passes PageRank' },
        { icon: '📖', tip: 'Use descriptive anchor text with target keywords' },
        { icon: '🗺️', tip: 'Ensure every important page is reachable within 3 clicks from homepage' },
        { icon: '❌', tip: 'Avoid orphan pages — every page should have at least 1 internal link pointing to it' },
        { icon: '⚖️', tip: 'Balance internal link equity — don\'t pour all links into one page' },
      ].map(t => `<div class="check-item check-info"><span class="check-icon">${t.icon}</span><div class="check-body"><span class="check-label" style="font-weight:400">${t.tip}</span></div></div>`).join('')}
    </div>
  `;

  // Draw force graph on canvas
  drawLinkGraph(paths, internal);
}

function drawLinkGraph(paths, links) {
  const canvas = document.getElementById('link-graph-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;

  // Create nodes
  const nodes = paths.slice(0, 15).map((path, i) => ({
    id: i, path,
    x: W/2 + Math.cos((i / paths.length) * Math.PI * 2) * (W * 0.35),
    y: H/2 + Math.sin((i / paths.length) * Math.PI * 2) * (H * 0.35),
    vx: 0, vy: 0,
    radius: path === '/' ? 18 : 10,
    isRoot: path === '/'
  }));

  // Simple force-directed layout (10 iterations)
  for (let iter = 0; iter < 20; iter++) {
    nodes.forEach(n => { n.vx = 0; n.vy = 0; });
    // Repulsion
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i+1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const dist = Math.sqrt(dx*dx + dy*dy) || 1;
        const force = 800 / (dist * dist);
        nodes[i].vx += (dx/dist) * force;
        nodes[i].vy += (dy/dist) * force;
        nodes[j].vx -= (dx/dist) * force;
        nodes[j].vy -= (dy/dist) * force;
      }
    }
    // Center attraction
    nodes.forEach(n => {
      n.vx += (W/2 - n.x) * 0.05;
      n.vy += (H/2 - n.y) * 0.05;
      n.x = Math.max(20, Math.min(W-20, n.x + n.vx * 0.1));
      n.y = Math.max(20, Math.min(H-20, n.y + n.vy * 0.1));
    });
  }

  // Draw
  ctx.fillStyle = '#111122';
  ctx.fillRect(0, 0, W, H);

  // Edges
  links.slice(0, 30).forEach(link => {
    const srcIdx = 0; // root
    let dstPath = '';
    try { dstPath = new URL(link.href).pathname.slice(0, 40); } catch {}
    const dst = nodes.find(n => n.path === dstPath || dstPath.startsWith(n.path));
    const src = nodes[srcIdx];
    if (!src || !dst || src === dst) return;
    ctx.beginPath();
    ctx.moveTo(src.x, src.y);
    ctx.lineTo(dst.x, dst.y);
    ctx.strokeStyle = 'rgba(0,255,136,0.15)';
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  // Nodes
  nodes.forEach(n => {
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
    ctx.fillStyle = n.isRoot ? '#00ff88' : 'rgba(68,136,255,0.8)';
    ctx.fill();
    ctx.strokeStyle = n.isRoot ? '#00ffaa' : 'rgba(68,136,255,0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Label
    ctx.fillStyle = '#f0f0ff';
    ctx.font = `${n.isRoot ? '10' : '8'}px Inter`;
    ctx.textAlign = 'center';
    const label = n.path === '/' ? 'Home' : n.path.split('/').filter(Boolean).slice(-1)[0]?.slice(0,12) || n.path.slice(0,12);
    ctx.fillText(label, n.x, n.y + n.radius + 10);
  });
}
