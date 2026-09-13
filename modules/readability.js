// modules/readability.js — Flesch-Kincaid readability scoring
import { progressBar, checkItem } from '../utils/dom-utils.js';

export function renderReadability(container, data) {
  const text = data.bodyText || '';
  const words = text.match(/\b\w+\b/g) || [];
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 5);
  const wordCount = words.length;
  const sentenceCount = Math.max(sentences.length, 1);
  const avgWordsPerSentence = wordCount / sentenceCount;

  // Count syllables
  const syllableCount = words.reduce((sum, w) => sum + countSyllables(w), 0);
  const avgSyllablesPerWord = syllableCount / Math.max(wordCount, 1);

  // Flesch Reading Ease (higher = easier, 0-100)
  const fleschEase = Math.max(0, Math.min(100,
    206.835 - (1.015 * avgWordsPerSentence) - (84.6 * avgSyllablesPerWord)
  ));

  // Flesch-Kincaid Grade Level
  const fkGrade = Math.max(0,
    (0.39 * avgWordsPerSentence) + (11.8 * avgSyllablesPerWord) - 15.59
  );

  // Gunning Fog
  const complexWords = words.filter(w => countSyllables(w) >= 3).length;
  const gunningFog = 0.4 * (avgWordsPerSentence + 100 * (complexWords / Math.max(wordCount, 1)));

  const easeLabel = getEaseLabel(fleschEase);
  const gradeLabel = getGradeLabel(fkGrade);
  const easeColor = fleschEase >= 60 ? 'var(--green)' : fleschEase >= 30 ? 'var(--yellow)' : 'var(--red)';

  container.innerHTML = `
    <!-- Key Scores -->
    <div class="stats-row">
      <div class="stat-box">
        <span class="stat-value" style="color:${easeColor}">${Math.round(fleschEase)}</span>
        <div class="stat-label">Flesch Ease</div>
      </div>
      <div class="stat-box">
        <span class="stat-value" style="color:${fkGrade<=8?'var(--green)':fkGrade<=12?'var(--yellow)':'var(--red)'}">${fkGrade.toFixed(1)}</span>
        <div class="stat-label">FK Grade</div>
      </div>
      <div class="stat-box">
        <span class="stat-value" style="color:${gunningFog<=12?'var(--green)':'var(--yellow)'}">${gunningFog.toFixed(1)}</span>
        <div class="stat-label">Gunning Fog</div>
      </div>
    </div>

    <!-- Flesch Reading Ease -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Flesch Reading Ease (${Math.round(fleschEase)}/100)</div>
      ${progressBar(fleschEase, 100, easeColor)}
      <div style="margin-top:8px">
        ${checkItem(`Reading Level: ${easeLabel.level}`, easeLabel.status,
          easeLabel.desc, easeLabel.fix)}
      </div>
      <div style="margin-top:8px;font-size:11px;color:var(--text-3)">
        <div style="display:flex;justify-content:space-between;margin-top:4px">
          <span style="color:var(--red)">0–30: Very Difficult</span>
          <span style="color:var(--yellow)">30–60: Moderate</span>
          <span style="color:var(--green)">60–100: Easy</span>
        </div>
      </div>
    </div>

    <!-- Grade Level -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Flesch-Kincaid Grade Level</div>
      ${checkItem(`Grade ${fkGrade.toFixed(1)} — ${gradeLabel}`, fkGrade<=8?'pass':fkGrade<=12?'warn':'fail',
        `Your content reads at a US Grade ${fkGrade.toFixed(1)} level`,
        fkGrade > 12 ? 'Simplify sentences and use shorter, more common words for better user engagement' : ''
      )}
    </div>

    <!-- Text Statistics -->
    <div class="card">
      <div class="card-title"><span class="dot"></span>Text Statistics</div>
      ${[
        ['Total Words', wordCount, wordCount >= 300 ? 'pass' : 'warn', wordCount < 300 ? 'Add more content — aim for 300+ words minimum' : ''],
        ['Total Sentences', sentenceCount, 'info', ''],
        ['Avg Words/Sentence', avgWordsPerSentence.toFixed(1), avgWordsPerSentence <= 20 ? 'pass' : 'warn', avgWordsPerSentence > 20 ? 'Keep sentences under 20 words for easier reading' : ''],
        ['Avg Syllables/Word', avgSyllablesPerWord.toFixed(2), avgSyllablesPerWord < 1.8 ? 'pass' : 'warn', ''],
        ['Complex Words (3+ syllables)', complexWords, complexWords / wordCount < 0.15 ? 'pass' : 'warn', ''],
        ['Total Syllables', syllableCount, 'info', ''],
      ].map(([label, val, status, fix]) => checkItem(label, status, String(val), fix)).join('')}
    </div>

    <!-- Readability Tips -->
    <div class="card">
      <div class="card-title"><span class="dot" style="background:var(--blue)"></span>Tips to Improve Readability</div>
      ${[
        { icon: '✂️', tip: 'Break long sentences into shorter ones (under 20 words)' },
        { icon: '📖', tip: 'Use common words instead of complex vocabulary where possible' },
        { icon: '📝', tip: 'Use bullet points and numbered lists to break up dense paragraphs' },
        { icon: '🔤', tip: 'Use subheadings (H2/H3) every 200–300 words' },
        { icon: '💬', tip: 'Write for your audience — Grade 6–8 works for most general content' },
      ].map(t => `
        <div class="check-item check-info">
          <span class="check-icon">${t.icon}</span>
          <div class="check-body"><span class="check-label" style="font-weight:400">${t.tip}</span></div>
        </div>
      `).join('')}
    </div>
  `;
}

function countSyllables(word) {
  word = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!word) return 0;
  if (word.length <= 3) return 1;
  word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  word = word.replace(/^y/, '');
  const m = word.match(/[aeiouy]{1,2}/g);
  return m ? m.length : 1;
}

function getEaseLabel(score) {
  if (score >= 90) return { level: 'Very Easy', desc: 'Easily understood by 11-year-olds', status: 'pass', fix: '' };
  if (score >= 70) return { level: 'Easy', desc: 'Conversational English, easy to understand', status: 'pass', fix: '' };
  if (score >= 60) return { level: 'Standard', desc: 'Understood by 13–15 year olds', status: 'pass', fix: '' };
  if (score >= 50) return { level: 'Fairly Difficult', desc: 'Best understood by college students', status: 'warn', fix: 'Simplify language for a wider audience' };
  if (score >= 30) return { level: 'Difficult', desc: 'Best understood by university graduates', status: 'warn', fix: 'Use shorter sentences and simpler words' };
  return { level: 'Very Confusing', desc: 'Best understood by professionals', status: 'fail', fix: 'Major rewrite recommended — content is too complex for most readers' };
}

function getGradeLabel(grade) {
  if (grade < 6) return 'Elementary';
  if (grade < 9) return 'Middle School';
  if (grade < 13) return 'High School';
  if (grade < 17) return 'College';
  return 'Post-Graduate';
}
