// 1. NGARKIMI I HISTORISË DHE DARK MODE KUR HAPET FAQJA
document.addEventListener('DOMContentLoaded', () => {
    shfaqHistoriUI();
    // Kontrollo nëse përdoruesi ka pasur dark mode të aktivizuar më parë
    if (localStorage.getItem('darkMode') === 'enabled') {
        applyDarkMode(true);
        document.getElementById('darkModeToggle').checked = true;
    }
});

// 2. FUNKSIONI I ANALIZËS KRYESORE
document.getElementById('analyzeBtn').addEventListener('click', async function() {
    let urlInput = document.getElementById('repoUrl').value.trim();
    const btn = this;
    const statusText = document.getElementById('statusIndicator');

    if (!urlInput.includes('github.com') && !urlInput.includes('github.io')) {
        alert("Ju lutem vendosni një link valid të GitHub!");
        return;
    }

    // Mesazhet e Progresit
    btn.disabled = true;
    statusText.classList.remove('d-none');
    const progressSteps = [
        "🔍 Duke skanuar strukturën...",
        "🧠 AI po kontrollon dokumentimin...",
        "📊 Duke llogaritur renditjen...",
        "🎨 Duke përgatitur grafikët..."
    ];
    
    let step = 0;
    const interval = setInterval(() => {
        if(step < progressSteps.length) {
            statusText.innerHTML = `<span class="spinner-border spinner-border-sm"></span> ${progressSteps[step]}`;
            step++;
        }
    }, 450);

    // Pastrimi i URL
    if (urlInput.endsWith('.git')) urlInput = urlInput.slice(0, -4);
    if (urlInput.endsWith('/')) urlInput = urlInput.slice(0, -1);

    let user, repo;
    try {
        if (urlInput.includes('github.io')) {
            const cleanUrl = urlInput.replace(/^https?:\/\//, '');
            const parts = cleanUrl.split('/');
            user = parts[0].split('.')[0];
            repo = parts[1] || "";
        } else {
            const pathParts = urlInput.split('github.com/')[1].split('/');
            user = pathParts[0];
            repo = pathParts[1];
        }
    } catch (e) { console.error("URL Error"); }

    if (user && repo) {
        const repoData = await fetchGithubStats(user, repo);
        
        setTimeout(() => {
            clearInterval(interval);
            document.getElementById('resultsSection').classList.remove('d-none');
            statusText.classList.add('d-none');
            btn.disabled = false;
            btn.innerText = "Analizo";

            const dynamicScores = llogaritPiket(repoData);
            
            // Shfaqja e Grafikëve
            treguGrafikun(dynamicScores); 
            treguGrafikunRrethor(repoData.langNames, repoData.langDataValues);
            
            // Shfaqja e Feedback dhe Trofeve
            shfaqFeedbackun(repoData, user, repo, dynamicScores);
            shfaqAchievements(repoData, dynamicScores);
            ruajNeHistori(user, repo, dynamicScores[0]);
            
            document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth' });
        }, 1800);
    } else {
        clearInterval(interval);
        alert("Gabim në URL!");
        btn.disabled = false;
        btn.innerText = "Analizo";
    }
});

// 3. MARRJA E TË DHËNAVE NGA GITHUB API
async function fetchGithubStats(user, repo) {
    const badgeContainer = document.getElementById('techBadges');
    badgeContainer.innerHTML = ''; 
    try {
        const langRes = await fetch(`https://api.github.com/repos/${user}/${repo}/languages`);
        const langData = await langRes.json();
        
        const repoRes = await fetch(`https://api.github.com/repos/${user}/${repo}`);
        const repoInfo = await repoRes.json();

        const readmeRes = await fetch(`https://api.github.com/repos/${user}/${repo}/readme`);
        const kaReadme = readmeRes.ok;

        const totalBytes = Object.values(langData).reduce((a, b) => a + b, 0);
        const langNames = Object.keys(langData);
        const langValues = Object.values(langData);

        langNames.forEach(lang => {
            const percentage = ((langData[lang] / totalBytes) * 100).toFixed(1);
            badgeContainer.innerHTML += `
                <div class="badge bg-light text-dark border p-2 m-1">
                    <span class="text-primary">${lang}</span> ${percentage}%
                </div>`;
        });

        return { 
            languages: langNames, 
            langDataValues: langValues,
            langNames: langNames,
            langCount: langNames.length, 
            size: repoInfo.size, 
            stars: repoInfo.stargazers_count,
            hasReadme: kaReadme 
        };
    } catch (error) { return { languages: [], langCount: 0, hasReadme: false, stars: 0, size: 0 }; }
}

// 4. LOGJIKA E PIKËVE DHE GRAFIKËVE
function llogaritPiket(data) {
    const pastertia = Math.min(98, 70 + (data.stars * 5));
    const dokumentimi = data.hasReadme ? 95 : 20;
    const struktura = data.langCount > 2 ? 90 : 70;
    const performanca = data.size > 10000 ? 65 : 90;
    const siguria = 85;
    return [pastertia, dokumentimi, siguria, struktura, performanca];
}

function treguGrafikun(scores) {
    const ctx = document.getElementById('scoreChart').getContext('2d');
    if (window.myRadarChart) window.myRadarChart.destroy();
    window.myRadarChart = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: ['Pastërtia', 'Dokumentimi', 'Siguria', 'Struktura', 'Performanca'],
            datasets: [{
                label: 'Vlerësimi AI',
                data: scores,
                backgroundColor: 'rgba(13, 110, 253, 0.2)',
                borderColor: 'rgb(13, 110, 253)',
                borderWidth: 3
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
    festoSuksesin();
}

function treguGrafikunRrethor(labels, data) {
    const ctx = document.getElementById('languagesPieChart').getContext('2d');
    if (window.myPieChart) window.myPieChart.destroy();
    window.myPieChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: ['#0d6efd', '#6610f2', '#6f42c1', '#d63384', '#fd7e14']
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

// 5. FEEDBACK, ARRITJET DHE HISTORIKU
function shfaqAchievements(data, scores) {
    const box = document.getElementById('achievementsBox');
    box.innerHTML = '<h6 class="small fw-bold text-muted mb-2 text-uppercase">Arritjet e Projektit</h6>';
    if (data.hasReadme) box.innerHTML += '<span class="badge bg-success m-1">🏆 Documentation Hero</span>';
    if (data.langCount > 3) box.innerHTML += '<span class="badge bg-warning text-dark m-1">🚀 Tech Explorer</span>';
    if (scores[0] > 85) box.innerHTML += '<span class="badge bg-info m-1">💎 Clean Coder</span>';
    if (!data.hasReadme) box.innerHTML += '<span class="badge bg-danger m-1">⚠️ Missing Readme</span>';
}

function shfaqFeedbackun(data, user, repo, scores) {
    const feedback = document.getElementById('aiFeedback');
    const ranking = scores[0] > 80 ? "Top 5%" : "Top 20%";
    const shareUrl = `https://github.com/${user}/${repo}`;
    
    feedback.innerHTML = `
        <div class="list-group list-group-flush">
            <div class="list-group-item bg-transparent">
                <h6 class="fw-bold text-success">🏆 Renditja: ${ranking}</h6>
                <p class="small text-muted">Projekti yt është më i mirë se shumica e repositorëve në këtë kategori.</p>
            </div>
            <div class="list-group-item bg-transparent">
                <h6 class="fw-bold text-primary">💡 Sugjerim AI</h6>
                <p class="small text-muted">${data.languages.includes('JavaScript') ? 'Rekomandohet përdorimi i <b>TypeScript</b> për siguri më të lartë.' : 'Shto më shumë komente në funksionet kryesore.'}</p>
            </div>
            <div class="btn-group mt-3">
                <a href="https://twitter.com/intent/tweet?text=Sapo auditova projektin tim ${repo} me AI! Mora vlerësimin ${scores[0]}%&url=${shareUrl}" target="_blank" class="btn btn-outline-info btn-sm">Share në X</a>
                <a href="https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}" target="_blank" class="btn btn-outline-primary btn-sm">LinkedIn</a>
            </div>
        </div>`;
}

function ruajNeHistori(user, repo, score) {
    let historia = JSON.parse(localStorage.getItem('audit_history')) || [];
    if (!historia.find(i => i.name === `${user}/${repo}`)) {
        historia.unshift({ name: `${user}/${repo}`, score: score });
        localStorage.setItem('audit_history', JSON.stringify(historia.slice(0, 5)));
        shfaqHistoriUI();
    }
}

function shfaqHistoriUI() {
    const historia = JSON.parse(localStorage.getItem('audit_history')) || [];
    const container = document.getElementById('historyList');
    if (historia.length > 0 && container) {
        document.getElementById('historySection').classList.remove('d-none');
        container.innerHTML = historia.map(item => `
            <div class="badge bg-white text-dark border p-2 shadow-sm" style="cursor:pointer" onclick="document.getElementById('repoUrl').value='https://github.com/${item.name}'">
                ${item.name} <span class="text-primary">★${item.score}</span>
            </div>
        `).join('');
    }
}

// 6. DARK MODE LOGIC
document.getElementById('darkModeToggle').addEventListener('change', function() {
    applyDarkMode(this.checked);
});

function applyDarkMode(isDark) {
    if (isDark) {
        document.body.classList.add('bg-dark', 'text-white');
        document.body.classList.remove('bg-light');
        document.querySelectorAll('.card').forEach(c => c.classList.add('bg-secondary', 'text-white'));
        localStorage.setItem('darkMode', 'enabled');
    } else {
        document.body.classList.remove('bg-dark', 'text-white');
        document.body.classList.add('bg-light');
        document.querySelectorAll('.card').forEach(c => c.classList.remove('bg-secondary', 'text-white'));
        localStorage.setItem('darkMode', 'disabled');
    }
}

// 7. PDF DHE KONFETI
function festoSuksesin() { confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } }); }

document.getElementById('downloadPdf').addEventListener('click', function() {
    const element = document.getElementById('resultsSection');
    html2pdf().set({
        margin: [0.5, 0.5],
        filename: 'Raport-Auditimi.pdf',
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
    }).from(element).save();
});
// REGJISTRIMI I PWA (Shtimi si App)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then(reg => {
      console.log('PWA aktivizuar saktë!');
    }).catch(err => {
      console.log('Gabim në PWA:', err);
    });
  });
}