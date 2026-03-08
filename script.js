document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const analyzeBtn = document.getElementById('analyze-btn');
    const topicInput = document.getElementById('topic-input');
    const toggleChartBtn = document.getElementById('toggle-chart-btn');
    const tweetsContainer = document.getElementById('tweets-container');
    
    // Stats Elements
    const positiveCountEl = document.getElementById('positive-count');
    const neutralCountEl = document.getElementById('neutral-count');
    const negativeCountEl = document.getElementById('negative-count');
    const totalTweetsEl = document.getElementById('total-tweets');

    // Chart Configuration
    let chartType = 'bar'; // 'bar' or 'doughnut'
    let sentimentChart = null;
    
    // Data State
    let data = {
        positive: 0,
        neutral: 0,
        negative: 0,
        total: 0
    };

    // Initialize Chart
    const initChart = () => {
        const ctx = document.getElementById('sentimentChart').getContext('2d');
        
        // Define colors
        const colors = {
            positive: 'rgba(23, 191, 99, 0.8)',
            neutral: 'rgba(255, 173, 31, 0.8)',
            negative: 'rgba(224, 36, 94, 0.8)',
            borders: {
                positive: 'rgb(23, 191, 99)',
                neutral: 'rgb(255, 173, 31)',
                negative: 'rgb(224, 36, 94)'
            }
        };

        const config = {
            type: chartType,
            data: {
                labels: ['Positive', 'Neutral', 'Negative'],
                datasets: [{
                    label: 'Sentiment Count',
                    data: [data.positive, data.neutral, data.negative],
                    backgroundColor: [colors.positive, colors.neutral, colors.negative],
                    borderColor: [colors.borders.positive, colors.borders.neutral, colors.borders.negative],
                    borderWidth: 1,
                    borderRadius: chartType === 'bar' ? 6 : 0,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: chartType === 'doughnut',
                        position: 'bottom',
                        labels: {
                            color: '#ffffff',
                            font: {
                                family: "'Inter', sans-serif"
                            }
                        }
                    }
                },
                scales: chartType === 'bar' ? {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)'
                        },
                        ticks: {
                            color: '#8899a6',
                            precision: 0
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: '#8899a6'
                        }
                    }
                } : {}
            }
        };

        if (sentimentChart) {
            sentimentChart.destroy();
        }
        
        Chart.defaults.color = '#8899a6';
        Chart.defaults.font.family = "'Inter', sans-serif";
        sentimentChart = new Chart(ctx, config);
    };

    // Update Stats Display
    const updateStats = () => {
        if (data.total === 0) return;
        
        const posPerc = Math.round((data.positive / data.total) * 100);
        const neuPerc = Math.round((data.neutral / data.total) * 100);
        const negPerc = Math.round((data.negative / data.total) * 100);

        positiveCountEl.innerText = `${posPerc}%`;
        neutralCountEl.innerText = `${neuPerc}%`;
        negativeCountEl.innerText = `${negPerc}%`;
        
        totalTweetsEl.innerText = data.total;
        
        // Update Chart
        if (sentimentChart) {
            sentimentChart.data.datasets[0].data = [data.positive, data.neutral, data.negative];
            sentimentChart.update();
        }
    };

    // Display a Single Tweet in the UI
    const renderTweet = (tweetData) => {
        const icons = {
            positive: 'fa-smile',
            neutral: 'fa-meh',
            negative: 'fa-frown'
        };
        
        const sentiment = tweetData.sentiment;
        
        // Create DOM Element
        const tweetEl = document.createElement('div');
        tweetEl.className = `tweet ${sentiment}`;
        tweetEl.innerHTML = `
            <div class="tweet-header">
                <span class="tweet-user">@${tweetData.user}</span>
                <span class="tweet-sentiment"><i class="fas ${icons[sentiment]}"></i></span>
            </div>
            <div class="tweet-text">${tweetData.text}</div>
        `;

        // Append to UI
        tweetsContainer.appendChild(tweetEl);
    };

    // Fetch Data from Python Backend
    const fetchRealData = async () => {
        const topic = topicInput.value.trim() || '#TechPulse';
        
        // Reset UI
        data = { positive: 0, neutral: 0, negative: 0, total: 0 };
        positiveCountEl.innerText = '0%';
        neutralCountEl.innerText = '0%';
        negativeCountEl.innerText = '0%';
        totalTweetsEl.innerText = '0';
        tweetsContainer.innerHTML = '';
        initChart();
        
        analyzeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Analyzing...';
        analyzeBtn.disabled = true;
        
        try {
            // Call Python API
            console.log("Fetching live data for: ", topic);
            const response = await fetch(`http://127.0.0.1:5000/api/analyze?topic=${encodeURIComponent(topic)}`);
            
            // Check if response is actually JSON
            const contentType = response.headers.get("content-type");
            if (!contentType || !contentType.includes("application/json")) {
                const text = await response.text();
                console.error("Non-JSON response received:", text);
                throw new Error(`The server returned an unexpected response (Status: ${response.status}). Make sure your Flask backend is running on port 5000.`);
            }

            const result = await response.json();
            
            if (!response.ok) {
                throw new Error(result.error || 'Failed to fetch data');
            }
            
            // Update State with real data
            data = result.stats;
            updateStats();
            
            // Render Tweets
            if (result.tweets && result.tweets.length > 0) {
                result.tweets.forEach(tweet => {
                    renderTweet(tweet);
                });
            } else {
                tweetsContainer.innerHTML = '<div style="padding: 15px; color: #8899a6; text-align: center;">No fresh tweets found for this topic right now.</div>';
            }
            
        } catch (error) {
            console.error("Analysis Error:", error);
            tweetsContainer.innerHTML = `<div style="padding: 15px; color: var(--danger); text-align: center;">Error: ${error.message}</div>`;
        } finally {
            analyzeBtn.innerHTML = 'Analyze Live';
            analyzeBtn.disabled = false;
        }
    };

    // Event Listeners
    analyzeBtn.addEventListener('click', fetchRealData);
    topicInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') fetchRealData();
    });

    if (toggleChartBtn) {
        toggleChartBtn.addEventListener('click', () => {
            chartType = chartType === 'bar' ? 'doughnut' : 'bar';
            toggleChartBtn.innerHTML = chartType === 'bar' ? '<i class="fas fa-chart-pie"></i>' : '<i class="fas fa-chart-bar"></i>';
            initChart();
        });
    }

    // Initialize empty chart on load
    initChart();
});
