/**
 * FitTrack Pro – Core JS Module
 * State management, SPA routing, calculations, and integrations
 */

document.addEventListener('DOMContentLoaded', () => {
  // ==========================================
  // 1. APPLICATION STATE DEFINITION
  // ==========================================
  const DEFAULT_STATE = {
    user: {
      name: "John Doe",
      age: 24,
      gender: "Male",
      height: 175,
      weight: 74.5,
      goal: "Muscle Building",
      email: "john.doe@example.com",
      password: "password123",
      rememberMe: true,
      isLoggedIn: true // Loaded by default for presentation ease
    },
    logs: [
      { date: "2026-06-15", weight: 76.0, workout: 40, burned: 280, water: 2000 },
      { date: "2026-06-16", weight: 75.8, workout: 45, burned: 310, water: 2250 },
      { date: "2026-06-17", weight: 75.5, workout: 50, burned: 350, water: 2500 },
      { date: "2026-06-18", weight: 75.2, workout: 30, burned: 210, water: 2000 },
      { date: "2026-06-19", weight: 75.0, workout: 60, burned: 420, water: 3000 },
      { date: "2026-06-20", weight: 74.7, workout: 45, burned: 320, water: 2500 },
      { date: "2026-06-21", weight: 74.5, workout: 55, burned: 380, water: 2750 }
    ],
    waterIntakeToday: 1750, // in ml
    notificationsEnabled: true,
    oledMode: false
  };

  let state = {};

  // Load from LocalStorage or use defaults
  function loadState() {
    const saved = localStorage.getItem('fittrack_state');
    if (saved) {
      try {
        state = JSON.parse(saved);
      } catch (e) {
        state = { ...DEFAULT_STATE };
      }
    } else {
      state = { ...DEFAULT_STATE };
    }
  }

  function saveState() {
    localStorage.setItem('fittrack_state', JSON.stringify(state));
  }

  loadState();

  // Reference variables for Chart.js instances to destroy them during updates
  let chartWeightInstance = null;
  let chartCaloriesInstance = null;
  let chartDurationInstance = null;
  let chartBmiInstance = null;
  let chartRadarInstance = null;

  // ==========================================
  // 2. SPA VIEW ROUTER
  // ==========================================
  const viewSections = {
    landing: document.getElementById('landing-page'),
    auth: document.getElementById('auth-page'),
    dashboard: document.getElementById('dashboard-layout')
  };

  const dashboardSubviews = {
    home: document.getElementById('subview-home'),
    bmi: document.getElementById('subview-bmi'),
    nutrition: document.getElementById('subview-nutrition'),
    tracker: document.getElementById('subview-tracker'),
    analytics: document.getElementById('subview-analytics'),
    reports: document.getElementById('subview-reports'),
    profile: document.getElementById('subview-profile'),
    settings: document.getElementById('subview-settings')
  };

  const navItems = document.querySelectorAll('.sidebar-nav .nav-item');
  const viewTitle = document.getElementById('current-view-title');

  function navigateTo(mainView, subview = 'home') {
    // Hide all main containers
    Object.keys(viewSections).forEach(key => {
      viewSections[key].classList.add('hidden');
    });

    // Show selected main view
    viewSections[mainView].classList.remove('hidden');

    if (mainView === 'dashboard') {
      // Hide all subviews
      Object.keys(dashboardSubviews).forEach(key => {
        dashboardSubviews[key].classList.remove('active');
      });

      // Show targeted subview
      if (dashboardSubviews[subview]) {
        dashboardSubviews[subview].classList.add('active');
        
        // Update sidebar links visual states
        navItems.forEach(item => {
          if (item.getAttribute('data-target') === subview) {
            item.classList.add('active');
          } else {
            item.classList.remove('active');
          }
        });

        // Set View Header Text
        const prettyTitles = {
          home: 'Dashboard Overview',
          bmi: 'Body Mass Index (BMI) Analytics',
          nutrition: 'Nutrition & Diet Optimization',
          tracker: 'Daily Performance Tracker',
          analytics: 'Advanced Chart Visualizations',
          reports: 'Monthly Fitness Report Summary',
          profile: 'User Profile & Physical Metrics',
          settings: 'System Configuration & Security'
        };
        viewTitle.textContent = prettyTitles[subview] || 'Dashboard';
      }

      // Close mobile navigation drawer if open
      document.getElementById('dashboard-layout').classList.remove('mobile-open');

      // Trigger subview renderers
      renderSubviewData(subview);
    }

    window.scrollTo(0, 0);
  }

  // Bind Sidebar Navigation Links
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const target = item.getAttribute('data-target');
      navigateTo('dashboard', target);
    });
  });

  // Landing Page Buttons
  document.getElementById('landing-login-btn').addEventListener('click', () => showAuthCard('login'));
  document.getElementById('landing-login-btn-mobile').addEventListener('click', () => showAuthCard('login'));
  document.getElementById('landing-get-started-btn').addEventListener('click', () => showAuthCard('register'));
  document.getElementById('landing-get-started-btn-mobile').addEventListener('click', () => showAuthCard('register'));
  document.getElementById('hero-get-started').addEventListener('click', () => showAuthCard('register'));
  document.getElementById('hero-explore').addEventListener('click', () => {
    document.getElementById('features-section').scrollIntoView({ behavior: 'smooth' });
  });

  // Mobile navigation toggles
  const landingMobileToggle = document.getElementById('landing-mobile-toggle');
  const landingMobileMenu = document.getElementById('landing-mobile-menu');
  landingMobileToggle.addEventListener('click', () => {
    landingMobileMenu.classList.toggle('open');
  });

  const dashboardMobileToggle = document.getElementById('dashboard-mobile-toggle');
  const sidebar = document.querySelector('.dashboard-sidebar');
  dashboardMobileToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    sidebar.classList.toggle('mobile-open');
  });

  // Clicking outside sidebar closes it on mobile
  document.addEventListener('click', (e) => {
    if (sidebar.classList.contains('mobile-open') && !sidebar.contains(e.target) && e.target !== dashboardMobileToggle) {
      sidebar.classList.remove('mobile-open');
    }
  });

  // ==========================================
  // 3. AUTHENTICATION MODULES
  // ==========================================
  const loginCard = document.getElementById('login-card');
  const registerCard = document.getElementById('register-card');

  function showAuthCard(type) {
    navigateTo('auth');
    if (type === 'login') {
      loginCard.classList.remove('hidden');
      registerCard.classList.add('hidden');
    } else {
      loginCard.classList.add('hidden');
      registerCard.classList.remove('hidden');
    }
  }

  document.getElementById('auth-to-register').addEventListener('click', (e) => {
    e.preventDefault();
    loginCard.classList.add('hidden');
    registerCard.classList.remove('hidden');
  });

  document.getElementById('auth-to-login').addEventListener('click', (e) => {
    e.preventDefault();
    registerCard.classList.add('hidden');
    loginCard.classList.remove('hidden');
  });

  document.getElementById('auth-logo-home').addEventListener('click', () => {
    navigateTo('landing');
  });

  // Submit Login
  document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const pass = document.getElementById('login-password').value;
    const remember = document.getElementById('login-remember').checked;

    if (email === state.user.email && pass === state.user.password) {
      state.user.isLoggedIn = true;
      state.user.rememberMe = remember;
      saveState();
      showToast("Access Granted. Welcome back to FitTrack Pro!", "success");
      updateThemeClasses();
      navigateTo('dashboard', 'home');
    } else {
      showToast("Authentication Failed. Check credentials.", "error");
    }
  });

  // Submit Registration & Onboarding
  document.getElementById('register-form').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = document.getElementById('register-name').value;
    const age = parseInt(document.getElementById('register-age').value);
    const gender = document.getElementById('register-gender').value;
    const goal = document.getElementById('register-goal').value;
    const height = parseFloat(document.getElementById('register-height').value);
    const weight = parseFloat(document.getElementById('register-weight').value);
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;

    // Build user profile
    state.user = {
      name,
      age,
      gender,
      height,
      weight,
      goal,
      email,
      password,
      isLoggedIn: true,
      rememberMe: true
    };

    // Add initial log entry for today
    const todayStr = getTodayDateString();
    state.logs = [
      { date: todayStr, weight: weight, workout: 0, burned: 0, water: 0 }
    ];
    state.waterIntakeToday = 0;

    saveState();
    showToast("Profile configured! Starting health dashboard.", "success");
    updateThemeClasses();
    navigateTo('dashboard', 'home');
  });

  // Logout Actions
  function performLogout() {
    state.user.isLoggedIn = false;
    saveState();
    showToast("Logged out successfully.", "info");
    navigateTo('landing');
  }

  document.getElementById('sidebar-logout-btn').addEventListener('click', performLogout);
  document.getElementById('dropdown-logout-btn').addEventListener('click', performLogout);

  // Profile dropdown menu visibility toggle
  const dropdownTrigger = document.getElementById('profile-dropdown-trigger');
  const dropdownMenu = document.getElementById('profile-dropdown');
  dropdownTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdownMenu.classList.toggle('show');
  });

  document.addEventListener('click', () => {
    dropdownMenu.classList.remove('show');
  });

  document.getElementById('dropdown-profile-btn').addEventListener('click', () => {
    navigateTo('dashboard', 'profile');
  });

  document.getElementById('dropdown-settings-btn').addEventListener('click', () => {
    navigateTo('dashboard', 'settings');
  });

  // ==========================================
  // 4. TOAST NOTIFICATION CONTROLLER
  // ==========================================
  const toastContainer = document.getElementById('toast-container');

  function showToast(message, type = 'success') {
    if (!state.notificationsEnabled) return;

    const toast = document.createElement('div');
    toast.className = `toast-item ${type}`;

    let iconName = 'check-circle';
    if (type === 'error') iconName = 'alert-octagon';
    if (type === 'info') iconName = 'info';

    toast.innerHTML = `
      <i data-lucide="${iconName}"></i>
      <span>${message}</span>
    `;

    toastContainer.appendChild(toast);
    lucide.createIcons();

    // Trigger visual slide-in
    setTimeout(() => {
      toast.classList.add('show');
    }, 50);

    // Fade-out and delete
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => {
        toast.remove();
      }, 400);
    }, 4000);
  }

  // ==========================================
  // 5. THEME & CLASS SYNC SYSTEM
  // ==========================================
  function updateThemeClasses() {
    // OLED Mode Sync
    if (state.oledMode) {
      document.body.classList.add('oled-mode');
    } else {
      document.body.classList.remove('oled-mode');
    }

    // Goal Accents Sync
    document.body.classList.remove('goal-weight-loss', 'goal-weight-gain', 'goal-muscle-building', 'goal-maintain-weight');
    
    if (state.user && state.user.goal) {
      const classMap = {
        "Weight Loss": "goal-weight-loss",
        "Weight Gain": "goal-weight-gain",
        "Muscle Building": "goal-muscle-building",
        "Maintain Weight": "goal-maintain-weight"
      };
      const themeClass = classMap[state.user.goal];
      if (themeClass) {
        document.body.classList.add(themeClass);
      }
    }
  }

  // Initialize Theme classes
  updateThemeClasses();

  // ==========================================
  // 6. HEALTH MATHEMATICS ENGINE
  // ==========================================

  // BMR & Calories Target Recommender
  function getCaloricCalculations(weight, height, age, gender, goal) {
    let bmr = 0;
    if (gender === "Male") {
      bmr = 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age);
    } else if (gender === "Female") {
      bmr = 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age);
    } else {
      // Mean of equations
      const maleBmr = 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age);
      const femaleBmr = 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age);
      bmr = (maleBmr + femaleBmr) / 2;
    }

    // TDEE with moderate activity coefficient
    const tdee = Math.round(bmr * 1.375);
    
    // Caloric budget target based on fitness goals
    let targetCalories = tdee;
    if (goal === "Weight Loss") targetCalories = tdee - 500;
    if (goal === "Weight Gain") targetCalories = tdee + 500;
    if (goal === "Muscle Building") targetCalories = tdee + 300;

    // Limit minimal safety thresholds
    if (targetCalories < 1200) targetCalories = 1200;

    // Macronutrient breakdown multipliers
    let macroSplits = { p: 0.25, c: 0.50, f: 0.25 }; // Default ratios
    if (goal === "Weight Loss") macroSplits = { p: 0.35, c: 0.35, f: 0.30 };
    if (goal === "Weight Gain") macroSplits = { p: 0.20, c: 0.55, f: 0.25 };
    if (goal === "Muscle Building") macroSplits = { p: 0.25, c: 0.45, f: 0.30 };

    const proteinGrams = Math.round((targetCalories * macroSplits.p) / 4);
    const carbsGrams = Math.round((targetCalories * macroSplits.c) / 4);
    const fatsGrams = Math.round((targetCalories * macroSplits.f) / 9);

    // Water recommendations (35ml per kg of weight)
    const targetWaterLitres = parseFloat(((weight * 35) / 1000).toFixed(1));

    return {
      bmr: Math.round(bmr),
      tdee,
      calories: targetCalories,
      protein: proteinGrams,
      carbs: carbsGrams,
      fats: fatsGrams,
      water: targetWaterLitres,
      splits: macroSplits
    };
  }

  // BMI Value & Health Range Category
  function calculateBmiVal(weight, height) {
    const heightMtrs = height / 100;
    const bmiVal = weight / (heightMtrs * heightMtrs);
    
    let category = "Normal Range";
    let cssClass = "normal";
    
    if (bmiVal < 18.5) {
      category = "Underweight";
      cssClass = "underweight";
    } else if (bmiVal >= 18.5 && bmiVal < 25) {
      category = "Normal Range";
      cssClass = "normal";
    } else if (bmiVal >= 25 && bmiVal < 30) {
      category = "Overweight";
      cssClass = "overweight";
    } else {
      category = "Obese";
      cssClass = "obese";
    }

    return {
      value: parseFloat(bmiVal.toFixed(1)),
      category,
      cssClass
    };
  }

  // Workout Streak Evaluator
  function evaluateWorkoutStreak(logs) {
    if (logs.length === 0) return 0;

    // Filter out logs that actually had exercise logged (>0 mins)
    const exerciseDates = logs
      .filter(l => l.workout > 0)
      .map(l => l.date)
      .sort((a, b) => new Date(b) - new Date(a)); // Sort descending

    if (exerciseDates.length === 0) return 0;

    let currentStreak = 0;
    const today = new Date(getTodayDateString());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const mostRecentLogDate = new Date(exerciseDates[0]);

    // Check if the user logged a workout today or yesterday to continue active streaks
    const diffTimeToday = Math.abs(today - mostRecentLogDate);
    const diffDaysToday = Math.ceil(diffTimeToday / (1000 * 60 * 60 * 24));

    if (diffDaysToday > 1) {
      // Streak broken
      return 0;
    }

    let checkDate = mostRecentLogDate;
    currentStreak = 1;

    for (let i = 1; i < exerciseDates.length; i++) {
      const nextLogDate = new Date(exerciseDates[i]);
      const diff = Math.abs(checkDate - nextLogDate);
      const diffDays = Math.round(diff / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        currentStreak++;
        checkDate = nextLogDate;
      } else if (diffDays === 0) {
        // Multiple entries on the same day, continue
        continue;
      } else {
        // Gap found, streak ends
        break;
      }
    }

    return currentStreak;
  }

  // Achievements/Badge Evaluator
  function updateAchievementBadges(logs, currentStreak) {
    const badges = {
      beginner: false,
      consistent: false,
      enthusiast: false,
      champion: false
    };

    if (logs.length >= 1) badges.beginner = true;
    if (currentStreak >= 3) badges.consistent = true;
    if (currentStreak >= 7) badges.enthusiast = true;
    
    // Total workout days logged >= 30
    const totalWorkoutDays = logs.filter(l => l.workout > 0).length;
    if (totalWorkoutDays >= 30) badges.champion = true;

    // Apply UI classes
    const updateBadgeUi = (id, active) => {
      const el = document.getElementById(id);
      if (el) {
        if (active) {
          el.classList.remove('locked');
        } else {
          el.classList.add('locked');
        }
      }
    };

    updateBadgeUi('badge-beginner', badges.beginner);
    updateBadgeUi('badge-consistent', badges.consistent);
    updateBadgeUi('badge-enthusiast', badges.enthusiast);
    updateBadgeUi('badge-champion', badges.champion);

    return badges;
  }

  // ==========================================
  // 7. SUB-VIEW DYNAMIC DATA RENDERING
  // ==========================================
  function renderSubviewData(subview) {
    // Sync header metrics always on dashboard render
    syncHeaderMetrics();

    switch (subview) {
      case 'home':
        renderHomeSubview();
        break;
      case 'bmi':
        renderBmiSubview();
        break;
      case 'nutrition':
        renderNutritionSubview();
        break;
      case 'tracker':
        renderTrackerSubview();
        break;
      case 'analytics':
        renderAnalyticsCharts();
        break;
      case 'reports':
        renderReportsSubview();
        break;
      case 'profile':
        renderProfileSubview();
        break;
      case 'settings':
        renderSettingsSubview();
        break;
    }
    
    // Refresh page Lucide icons SVG rendering
    lucide.createIcons();
  }

  // Synchronize dashboard navigation bar details
  function syncHeaderMetrics() {
    const user = state.user;
    
    // Username and avatar character
    document.getElementById('header-user-name').textContent = user.name;
    document.getElementById('header-avatar-initial').textContent = user.name.charAt(0).toUpperCase();
    
    // Active Goal badge and indicators
    const headerGoal = document.getElementById('header-goal-text');
    headerGoal.textContent = user.goal;
    
    // Streak calculations
    const activeStreak = evaluateWorkoutStreak(state.logs);
    document.getElementById('header-streak-count').textContent = activeStreak;
  }

  // SUBVIEW: HOME
  function renderHomeSubview() {
    const user = state.user;
    const logs = state.logs;
    
    // Calculate values
    const latestLog = logs[logs.length - 1] || { weight: user.weight, workout: 0, burned: 0 };
    const bmiCalculated = calculateBmiVal(latestLog.weight, user.height);
    const nutritionGoals = getCaloricCalculations(latestLog.weight, user.height, user.age, user.gender, user.goal);
    
    // Set Weight Card
    document.getElementById('stat-weight').textContent = latestLog.weight.toFixed(1);
    const weightTrendEl = document.getElementById('stat-weight-trend');
    if (logs.length >= 2) {
      const prevWeight = logs[logs.length - 2].weight;
      const weightDiff = latestLog.weight - prevWeight;
      const weightPct = ((weightDiff / prevWeight) * 100).toFixed(1);
      
      if (weightDiff < 0) {
        weightTrendEl.className = "stat-trend text-emerald";
        weightTrendEl.innerHTML = `<i data-lucide="trending-down"></i> ${weightPct}% <span class="trend-lbl">vs yesterday</span>`;
      } else if (weightDiff > 0) {
        weightTrendEl.className = "stat-trend text-rose";
        weightTrendEl.innerHTML = `<i data-lucide="trending-up"></i> +${weightPct}% <span class="trend-lbl">vs yesterday</span>`;
      } else {
        weightTrendEl.className = "stat-trend text-secondary";
        weightTrendEl.innerHTML = `No change <span class="trend-lbl">vs yesterday</span>`;
      }
    } else {
      weightTrendEl.className = "stat-trend text-secondary";
      weightTrendEl.innerHTML = `Log metrics to calculate trend`;
    }

    // Set BMI Card
    document.getElementById('stat-bmi').textContent = bmiCalculated.value;
    const bmiCatEl = document.getElementById('stat-bmi-category');
    bmiCatEl.textContent = bmiCalculated.category;
    bmiCatEl.className = `stat-trend badge-category text-white bmi-badge-${bmiCalculated.cssClass}`;
    
    // Inject mini classes for background
    if (bmiCalculated.cssClass === 'normal') bmiCatEl.style.backgroundColor = 'var(--accent)';
    if (bmiCalculated.cssClass === 'underweight') bmiCatEl.style.backgroundColor = 'var(--primary)';
    if (bmiCalculated.cssClass === 'overweight') bmiCatEl.style.backgroundColor = 'var(--warning)';
    if (bmiCalculated.cssClass === 'obese') bmiCatEl.style.backgroundColor = 'var(--danger)';

    // Set Daily Calorie Required Card
    document.getElementById('stat-calories').textContent = nutritionGoals.calories.toLocaleString();
    document.getElementById('stat-calories-goal-lbl').textContent = `Target for ${user.goal}`;

    // Set Protein Card
    document.getElementById('stat-protein').textContent = nutritionGoals.protein;

    // Set Workout Card
    document.getElementById('stat-workout-time').textContent = latestLog.workout;
    const workoutTrendEl = document.getElementById('stat-workout-trend');
    if (logs.length >= 2) {
      const prevWorkout = logs[logs.length - 2].workout;
      const workoutDiff = latestLog.workout - prevWorkout;
      if (workoutDiff > 0) {
        workoutTrendEl.className = "stat-trend text-emerald";
        workoutTrendEl.innerHTML = `<i data-lucide="trending-up"></i> +${workoutDiff}m <span class="trend-lbl">vs yesterday</span>`;
      } else if (workoutDiff < 0) {
        workoutTrendEl.className = "stat-trend text-rose";
        workoutTrendEl.innerHTML = `<i data-lucide="trending-down"></i> ${workoutDiff}m <span class="trend-lbl">vs yesterday</span>`;
      } else {
        workoutTrendEl.className = "stat-trend text-secondary";
        workoutTrendEl.innerHTML = `Same duration <span class="trend-lbl">vs yesterday</span>`;
      }
    } else {
      workoutTrendEl.className = "stat-trend text-secondary";
      workoutTrendEl.innerHTML = `No logs recorded`;
    }

    // Set Calories Burned Card
    document.getElementById('stat-burned').textContent = latestLog.burned;

    // Synchronize Goal Selection widget active state borders
    document.querySelectorAll('.goal-card').forEach(card => {
      card.classList.remove('active');
      if (card.getAttribute('data-goal') === user.goal) {
        card.classList.add('active');
      }
    });

    // Render Sparklines for 6 cards
    renderHomeSparklines(logs);

    // Render Water Intake widget
    renderWaterTrackerWidget(nutritionGoals.water);

    // Update Badges & Streaks
    const activeStreak = evaluateWorkoutStreak(logs);
    document.getElementById('streak-days-span').textContent = activeStreak;
    updateAchievementBadges(logs, activeStreak);
  }

  // Draw 6 Sparklines using Lightweight Canvas drawer
  function renderHomeSparklines(logs) {
    const limit = 7;
    // Pad array with zeros if logs are too short
    const getPaddedData = (extractor) => {
      let data = logs.map(extractor);
      if (data.length < limit) {
        const padding = Array(limit - data.length).fill(data[0] || 0);
        data = [...padding, ...data];
      }
      return data.slice(-limit);
    };

    const weights = getPaddedData(l => l.weight);
    const bmis = getPaddedData(l => calculateBmiVal(l.weight, state.user.height).value);
    const calories = getPaddedData(() => getCaloricCalculations(state.user.weight, state.user.height, state.user.age, state.user.gender, state.user.goal).calories);
    const protein = getPaddedData(() => getCaloricCalculations(state.user.weight, state.user.height, state.user.age, state.user.gender, state.user.goal).protein);
    const workouts = getPaddedData(l => l.workout);
    const burned = getPaddedData(l => l.burned);

    drawSparklineCanvas("sparkline-weight", weights, "#06B6D4");
    drawSparklineCanvas("sparkline-bmi", bmis, "#4F46E5");
    drawSparklineCanvas("sparkline-calories", calories, "#EF4444");
    drawSparklineCanvas("sparkline-protein", protein, "#F59E0B");
    drawSparklineCanvas("sparkline-duration", workouts, "#10B981");
    drawSparklineCanvas("sparkline-burned", burned, "#F97316");
  }

  // Lightweight Canvas Sparkline Drawing Utility
  function drawSparklineCanvas(canvasId, dataPoints, color) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;

    // Clear previous drawing
    ctx.clearRect(0, 0, width, height);

    if (dataPoints.length === 0) return;

    // Scale calculation
    const minVal = Math.min(...dataPoints) * 0.99; // Slightly lower than min for padding
    const maxVal = Math.max(...dataPoints) * 1.01; // Slightly higher than max
    const valRange = maxVal - minVal || 1;

    const points = dataPoints.map((val, idx) => {
      const x = (idx / (dataPoints.length - 1)) * (width - 4) + 2;
      const y = height - ((val - minVal) / valRange) * (height - 4) - 2;
      return { x, y };
    });

    // Draw Line
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      // Curved line matching spline behavior
      const xc = (points[i].x + points[i - 1].x) / 2;
      const yc = (points[i].y + points[i - 1].y) / 2;
      ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, xc, yc);
    }
    ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Draw Gradient Fill beneath Sparkline
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, color + "26"); // 15% opacity hex transparency
    grad.addColorStop(1, "transparent");
    ctx.fillStyle = grad;
    ctx.fill();
  }

  // Water Widget Progress ring sync
  function renderWaterTrackerWidget(waterGoal) {
    const currentWaterLtr = parseFloat((state.waterIntakeToday / 1000).toFixed(2));
    document.getElementById('water-current-val').textContent = currentWaterLtr;
    document.getElementById('water-goal-val').textContent = waterGoal;

    const ring = document.getElementById('water-progress-ring');
    // Ring circumference is 282.7 (2 * PI * r(45))
    const c = 282.7;
    const percentage = Math.min(currentWaterLtr / waterGoal, 1);
    const offset = c - (percentage * c);
    ring.style.strokeDashoffset = offset;
  }

  // Goal Selector Interactivity click binders
  document.querySelectorAll('.goal-card').forEach(card => {
    card.addEventListener('click', () => {
      const selectedGoal = card.getAttribute('data-goal');
      state.user.goal = selectedGoal;
      saveState();
      updateThemeClasses();
      syncHeaderMetrics();
      showToast(`Goal set to: ${selectedGoal}. Recomputing targets!`, "info");
      renderSubviewData('home');
    });
  });

  // Water Tracker controls binding
  document.getElementById('btn-add-water-250').addEventListener('click', () => {
    state.waterIntakeToday += 250;
    if (state.waterIntakeToday > 8000) state.waterIntakeToday = 8000;
    saveState();
    showToast("Logged 250ml water intake.", "info");
    renderHomeSubview();
  });

  document.getElementById('btn-add-water-500').addEventListener('click', () => {
    state.waterIntakeToday += 500;
    if (state.waterIntakeToday > 8000) state.waterIntakeToday = 8000;
    saveState();
    showToast("Logged 500ml water intake.", "info");
    renderHomeSubview();
  });

  document.getElementById('btn-reset-water').addEventListener('click', () => {
    state.waterIntakeToday = 0;
    saveState();
    showToast("Reset water logging values.", "info");
    renderHomeSubview();
  });

  // SUBVIEW: BMI CALCULATOR
  function renderBmiSubview() {
    const user = state.user;
    
    // Set fields defaults
    document.getElementById('bmi-height').value = user.height;
    document.getElementById('bmi-weight').value = user.weight;

    const bmiRes = calculateBmiVal(user.weight, user.height);
    updateBmiGauge(bmiRes);
  }

  function updateBmiGauge(bmiRes) {
    const gaugeVal = document.getElementById('gauge-bmi-val');
    const banner = document.getElementById('bmi-category-banner');
    const tipsBox = document.getElementById('bmi-tips-box');
    const indicator = document.getElementById('gauge-indicator');

    gaugeVal.textContent = bmiRes.value;
    banner.textContent = `Classification: ${bmiRes.category}`;
    banner.className = `bmi-category-banner ${bmiRes.cssClass}`;

    // Update gauge indicator arc
    // Stroke circumference is roughly 125.6 (PI * r(40)) for half circle
    const c = 125.6;
    
    // Map BMI from 15 to 35 on gauge
    const minBmi = 15;
    const maxBmi = 35;
    let pct = (bmiRes.value - minBmi) / (maxBmi - minBmi);
    if (pct < 0) pct = 0;
    if (pct > 1) pct = 1;

    // Stroke-dashoffset starts at c (fully empty) and goes to 0 (fully full)
    const offset = c - (pct * c);
    indicator.style.strokeDashoffset = offset;

    // Recommendation text tips
    const tips = {
      underweight: "<strong>Health Recommendations:</strong> Enhance protein frequency, balance strength workouts to gain mass safely, and consult nutritional experts for surplus advice.",
      normal: "<strong>Health Recommendations:</strong> You are in a healthy body weight range. Maintain active strength splits, consume fresh micronutrients, and stay consistency driven.",
      overweight: "<strong>Health Recommendations:</strong> Incorporate high intensity circuits, reduce simple sugars, prioritize fiber, and maintain daily calorie deficits.",
      obese: "<strong>Health Recommendations:</strong> Initiate clinical evaluations, structure progressive cardio habits, reduce sodium density, and maintain consistent caloric deficits."
    };
    tipsBox.innerHTML = `<p class="text-sm">${tips[bmiRes.cssClass] || tips.normal}</p>`;
  }

  // Handle BMI Form Calculation
  document.getElementById('bmi-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const h = parseFloat(document.getElementById('bmi-height').value);
    const w = parseFloat(document.getElementById('bmi-weight').value);
    
    const bmiRes = calculateBmiVal(w, h);
    updateBmiGauge(bmiRes);
    showToast(`BMI calculated: ${bmiRes.value} (${bmiRes.category})`, "success");
  });

  // SUBVIEW: NUTRITION RECOMMENDATIONS
  function renderNutritionSubview() {
    const user = state.user;
    
    document.getElementById('nutrition-active-goal').textContent = user.goal;
    
    const latestWeight = state.logs.length > 0 ? state.logs[state.logs.length - 1].weight : user.weight;
    const calc = getCaloricCalculations(latestWeight, user.height, user.age, user.gender, user.goal);

    // Inject numerical tags
    document.getElementById('nutrition-calories-val').textContent = calc.calories.toLocaleString();
    document.getElementById('nutrition-water-val').textContent = calc.water;
    document.getElementById('nutrition-protein-val').textContent = calc.protein;
    document.getElementById('nutrition-carbs-val').textContent = calc.carbs;
    document.getElementById('nutrition-fats-val').textContent = calc.fats;

    // Set percentage share texts
    document.getElementById('nutrition-protein-pct-text').textContent = Math.round(calc.splits.p * 100);
    document.getElementById('nutrition-carbs-pct-text').textContent = Math.round(calc.splits.c * 100);
    document.getElementById('nutrition-fats-pct-text').textContent = Math.round(calc.splits.f * 100);

    // Set macronutrient progress visualizer widths
    document.getElementById('bar-protein-pct').style.width = `${calc.splits.p * 100}%`;
    document.getElementById('bar-carbs-pct').style.width = `${calc.splits.c * 100}%`;
    document.getElementById('bar-fats-pct').style.width = `${calc.splits.f * 100}%`;

    // Inject personalized Meal Guide descriptions based on goal
    const mealPlanContent = document.getElementById('nutrition-meal-plan');
    const plans = {
      "Weight Loss": `
        <div class="diet-plan-row">
          <div class="diet-section">
            <h5>Recommended Food Groups (Caloric Deficit)</h5>
            <ul class="diet-list">
              <li>Lean proteins: Grilled chicken breast, cod fillets, egg whites, tofu.</li>
              <li>High-fiber complex carbohydrates: Broccoli, spinach, brown rice, oats.</li>
              <li>Healthy essential fats: Small portions of avocado, olive oil, almonds.</li>
              <li>Hydration focus: Cold herbal tea, infused citrus water.</li>
            </ul>
          </div>
          <div class="diet-section">
            <h5>Suggested Meal Timing Routine</h5>
            <ul class="diet-list">
              <li>Breakfast (8 AM): Spinach egg-white omelet with a slice of whole wheat toast.</li>
              <li>Lunch (1 PM): Large mixed green salad with shredded grilled turkey breasts.</li>
              <li>Snack (4 PM): Greek yogurt (0% fat) with fresh raspberries.</li>
              <li>Dinner (7 PM): Steamed Atlantic salmon with asparagus spears.</li>
            </ul>
          </div>
        </div>
      `,
      "Weight Gain": `
        <div class="diet-plan-row">
          <div class="diet-section">
            <h5>Recommended Food Groups (Caloric Surplus)</h5>
            <ul class="diet-list">
              <li>Energy-dense nutrient profiles: Whole eggs, fatty salmon, lean beef.</li>
              <li>Volumetric complex carbohydrates: Sweet potatoes, quinoa, oats, whole pasta.</li>
              <li>Nutrient fats density: Nut butters, walnuts, olive oil, coconut oil.</li>
              <li>Mass gain liquids: Fruit and whey smoothies, whole fat milk.</li>
            </ul>
          </div>
          <div class="diet-section">
            <h5>Suggested Meal Timing Routine</h5>
            <ul class="diet-list">
              <li>Breakfast (8 AM): 3 whole scrambled eggs, oats in milk, banana, peanut butter.</li>
              <li>Lunch (1 PM): Beef rice bowls topped with avocado slices and roasted seeds.</li>
              <li>Snack (4 PM): Whey protein shake blended with walnuts and oat flour.</li>
              <li>Dinner (7 PM): Ribeye steak, baked potatoes with sour cream, buttered broccoli.</li>
            </ul>
          </div>
        </div>
      `,
      "Muscle Building": `
        <div class="diet-plan-row">
          <div class="diet-section">
            <h5>Recommended Food Groups (Anabolic Splits)</h5>
            <ul class="diet-list">
              <li>High nitrogen proteins: Tuna, turkey loin, chicken thighs, cottage cheese.</li>
              <li>Glycogen loading carbohydrates: White rice, jasmine rice, cream of rice.</li>
              <li>Essential hormone fats: Salmon oil, whole nuts, free-range egg yolks.</li>
              <li>Workout nutrition: BCAA/EAA drinks, fast digesting carbohydrates post-lifting.</li>
            </ul>
          </div>
          <div class="diet-section">
            <h5>Suggested Meal Timing Routine</h5>
            <ul class="diet-list">
              <li>Breakfast (8 AM): Oats cooked with whey protein powder and blueberries.</li>
              <li>Lunch (1 PM): Jasmine rice with sautéed turkey steak strips and bell peppers.</li>
              <li>Pre-Workout (4 PM): Rice cakes with peanut butter and sliced banana.</li>
              <li>Dinner (7 PM): Grilled beef sirloin, sweet potato wedges, roasted green beans.</li>
            </ul>
          </div>
        </div>
      `,
      "Maintain Weight": `
        <div class="diet-plan-row">
          <div class="diet-section">
            <h5>Recommended Food Groups (Isocaloric Balance)</h5>
            <ul class="diet-list">
              <li>Sustained protein sources: Whole chicken breast, wild cod, lean pork tenderloin.</li>
              <li>Balanced carbohydrates: Sweet potato, brown rice, whole-grain breads.</li>
              <li>Anti-inflammatory fats: Olive oil, walnuts, clean flax seed kernels.</li>
              <li>Vital mineral hydration: Light coconut water, clean mineral spring water.</li>
            </ul>
          </div>
          <div class="diet-section">
            <h5>Suggested Meal Timing Routine</h5>
            <ul class="diet-list">
              <li>Breakfast (8 AM): 2 boiled eggs, whole grain toast, sliced avocado.</li>
              <li>Lunch (1 PM): Chicken breast wraps filled with crunchy lettuce and light humus.</li>
              <li>Snack (4 PM): Low fat cottage cheese served with pineapple chunks.</li>
              <li>Dinner (7 PM): Sea bass fillets with steamed broccoli and herbed quinoa.</li>
            </ul>
          </div>
        </div>
      `
    };

    mealPlanContent.innerHTML = plans[user.goal] || plans["Maintain Weight"];
  }

  // SUBVIEW: DAILY PROGRESS TRACKER
  function renderTrackerSubview() {
    const tableBody = document.getElementById('tracker-table-body');
    tableBody.innerHTML = '';

    // Set Default Log Date to local time today
    document.getElementById('track-date').value = getTodayDateString();

    const sortedLogs = [...state.logs].sort((a, b) => new Date(b.date) - new Date(a.date)); // Sort descending for table view

    if (sortedLogs.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="6" class="text-center text-muted">No logs recorded yet. Add your first record to begin tracking.</td>
        </tr>
      `;
      return;
    }

    sortedLogs.forEach((log, index) => {
      // Re-map actual index from sorted view back to state array key
      const actualStateIndex = state.logs.findIndex(l => l.date === log.date && l.weight === log.weight);
      
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${formatPrettyDate(log.date)}</td>
        <td>${log.weight.toFixed(1)}</td>
        <td>${log.workout}</td>
        <td>${log.burned}</td>
        <td>${log.water}</td>
        <td class="text-center">
          <button class="btn-delete-row" data-index="${actualStateIndex}">
            <i data-lucide="trash-2"></i>
          </button>
        </td>
      `;
      tableBody.appendChild(row);
    });

    // Bind delete row buttons
    document.querySelectorAll('.btn-delete-row').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(btn.getAttribute('data-index'));
        if (confirm("Are you sure you want to delete this log entry?")) {
          const removed = state.logs.splice(idx, 1);
          saveState();
          showToast(`Deleted record for ${formatPrettyDate(removed[0].date)}`, "info");
          renderTrackerSubview();
        }
      });
    });
  }

  // Save/Add daily tracker record
  document.getElementById('tracker-log-form').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const date = document.getElementById('track-date').value;
    const weight = parseFloat(document.getElementById('track-weight').value);
    const workout = parseInt(document.getElementById('track-workout').value);
    const burned = parseInt(document.getElementById('track-burned').value);
    const water = parseInt(document.getElementById('track-water').value);

    // Overwrite existing record on same date, or insert new
    const existingIndex = state.logs.findIndex(l => l.date === date);
    if (existingIndex !== -1) {
      state.logs[existingIndex] = { date, weight, workout, burned, water };
      showToast(`Updated entry for ${formatPrettyDate(date)}`, "success");
    } else {
      state.logs.push({ date, weight, workout, burned, water });
      showToast(`Added record for ${formatPrettyDate(date)}`, "success");
    }

    // Sort state logs ascending by date
    state.logs.sort((a, b) => new Date(a.date) - new Date(b.date));

    // Update today's water counter if date matches local today
    if (date === getTodayDateString()) {
      state.waterIntakeToday = water;
    }

    saveState();
    renderTrackerSubview();
  });

  // SUBVIEW: ANALYTICS (CHART.JS VISUALS)
  function renderAnalyticsCharts() {
    const logs = state.logs;
    
    if (logs.length === 0) {
      showToast("Log progress data to view visualization charts.", "info");
      return;
    }

    const labels = logs.map(l => formatShortDate(l.date));
    const weights = logs.map(l => l.weight);
    const caloriesBurned = logs.map(l => l.burned);
    const durations = logs.map(l => l.workout);
    const bmis = logs.map(l => calculateBmiVal(l.weight, state.user.height).value);

    // Global Chart.js Styles Configuration
    Chart.defaults.color = '#94A3B8';
    Chart.defaults.font.family = 'Inter, sans-serif';
    Chart.defaults.font.size = 11;

    // 1. Weight Progress Line Chart
    if (chartWeightInstance) chartWeightInstance.destroy();
    const ctxWeight = document.getElementById('chart-weight-progress').getContext('2d');
    const weightGradient = ctxWeight.createLinearGradient(0, 0, 0, 250);
    weightGradient.addColorStop(0, 'rgba(6, 182, 212, 0.4)');
    weightGradient.addColorStop(1, 'rgba(6, 182, 212, 0)');
    
    chartWeightInstance = new Chart(ctxWeight, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Weight (kg)',
          data: weights,
          borderColor: '#06B6D4',
          borderWidth: 3,
          backgroundColor: weightGradient,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#06B6D4',
          pointHoverRadius: 6
        }]
      },
      options: getCommonChartOptions('Weight progression over time')
    });

    // 2. Calories Burned Bar Chart
    if (chartCaloriesInstance) chartCaloriesInstance.destroy();
    const ctxCal = document.getElementById('chart-calories-burned').getContext('2d');
    chartCaloriesInstance = new Chart(ctxCal, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Calories Burned (kcal)',
          data: caloriesBurned,
          backgroundColor: '#EF4444',
          borderRadius: 6,
          borderSkipped: false
        }]
      },
      options: getCommonChartOptions('Active calories burned')
    });

    // 3. Workout Duration Area Chart
    if (chartDurationInstance) chartDurationInstance.destroy();
    const ctxDur = document.getElementById('chart-workout-duration').getContext('2d');
    const durGradient = ctxDur.createLinearGradient(0, 0, 0, 250);
    durGradient.addColorStop(0, 'rgba(16, 185, 129, 0.4)');
    durGradient.addColorStop(1, 'rgba(16, 185, 129, 0)');

    chartDurationInstance = new Chart(ctxDur, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Workout Minutes',
          data: durations,
          borderColor: '#10B981',
          borderWidth: 3,
          backgroundColor: durGradient,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#10B981',
          pointHoverRadius: 6
        }]
      },
      options: getCommonChartOptions('Daily active time durations')
    });

    // 4. BMI Trend Line Graph
    if (chartBmiInstance) chartBmiInstance.destroy();
    const ctxBmi = document.getElementById('chart-bmi-trend').getContext('2d');
    const bmiGradient = ctxBmi.createLinearGradient(0, 0, 0, 250);
    bmiGradient.addColorStop(0, 'rgba(79, 70, 229, 0.4)');
    bmiGradient.addColorStop(1, 'rgba(79, 70, 229, 0)');

    chartBmiInstance = new Chart(ctxBmi, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'BMI Score',
          data: bmis,
          borderColor: '#4F46E5',
          borderWidth: 3,
          backgroundColor: bmiGradient,
          fill: true,
          tension: 0.3,
          pointBackgroundColor: '#4F46E5',
          pointHoverRadius: 6
        }]
      },
      options: getCommonChartOptions('BMI rating trends')
    });

    // 5. Weekly Performance Radar Chart
    if (chartRadarInstance) chartRadarInstance.destroy();
    const ctxRadar = document.getElementById('chart-weekly-radar').getContext('2d');
    
    // Generate mock score based on actual averages
    const avgWorkout = getAverageValue(logs, 'workout');
    const avgBurned = getAverageValue(logs, 'burned');
    const avgWater = getAverageValue(logs, 'water');
    const hydrationRating = Math.min((avgWater / 2500) * 100, 100);
    const durationRating = Math.min((avgWorkout / 45) * 100, 100);
    const burnRating = Math.min((avgBurned / 350) * 100, 100);
    const consistencyRating = Math.min((logs.length / 7) * 100, 100);
    
    const goalMap = { "Weight Loss": 90, "Weight Gain": 85, "Muscle Building": 95 };
    const dietRating = goalMap[state.user.goal] || 80;

    chartRadarInstance = new Chart(ctxRadar, {
      type: 'radar',
      data: {
        labels: ['Hydration', 'Active Workouts', 'Calories Burned', 'Consistency', 'Dietary Goals'],
        datasets: [{
          label: 'My Health Metrics (%)',
          data: [hydrationRating, durationRating, burnRating, consistencyRating, dietRating],
          borderColor: '#F59E0B',
          borderWidth: 2,
          backgroundColor: 'rgba(245, 158, 11, 0.15)',
          pointBackgroundColor: '#F59E0B',
          pointHoverRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          r: {
            grid: { color: 'rgba(255, 255, 255, 0.08)' },
            angleLines: { color: 'rgba(255, 255, 255, 0.08)' },
            pointLabels: { color: '#F1F5F9', font: { size: 10, weight: 600 } },
            ticks: { display: false, color: '#94A3B8', backdropColor: 'transparent' },
            min: 0,
            max: 100
          }
        }
      }
    });
  }

  // Common Configuration Builder for Chart.js
  function getCommonChartOptions(titleText) {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        x: {
          grid: { color: 'rgba(255, 255, 255, 0.05)', display: false },
          ticks: { color: '#94A3B8' }
        },
        y: {
          grid: { color: 'rgba(255, 255, 255, 0.08)' },
          ticks: { color: '#94A3B8' }
        }
      }
    };
  }

  // SUBVIEW: REPORTS & PRINTING
  function renderReportsSubview() {
    const user = state.user;
    const logs = state.logs;

    document.getElementById('report-client-name').textContent = user.name;
    document.getElementById('report-date-str').textContent = new Date().toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric'
    });

    if (logs.length === 0) {
      document.getElementById('report-avg-burned').textContent = "0 kcal";
      document.getElementById('report-avg-workout').textContent = "0 mins";
      document.getElementById('report-weight-change').textContent = "-- kg";
      document.getElementById('report-bmi-change').textContent = "--";
      document.getElementById('report-progress-pct').textContent = "0%";
      document.getElementById('report-progress-circle').style.strokeDashoffset = 251; // Emtpy circle
      document.getElementById('report-evaluation-text').textContent = "Log records in tracker to generate analytical reviews.";
      return;
    }

    const avgBurn = Math.round(getAverageValue(logs, 'burned'));
    const avgWork = Math.round(getAverageValue(logs, 'workout'));
    
    const firstWeight = logs[0].weight;
    const lastWeight = logs[logs.length - 1].weight;
    const weightShift = parseFloat((lastWeight - firstWeight).toFixed(1));
    const weightShiftStr = weightShift > 0 ? `+${weightShift} kg` : `${weightShift} kg`;

    const firstBmi = calculateBmiVal(firstWeight, user.height).value;
    const lastBmi = calculateBmiVal(lastWeight, user.height).value;
    const bmiShift = parseFloat((lastBmi - firstBmi).toFixed(1));
    const bmiShiftStr = bmiShift > 0 ? `+${bmiShift}` : `${bmiShift}`;

    document.getElementById('report-avg-burned').textContent = `${avgBurn} kcal`;
    document.getElementById('report-avg-workout').textContent = `${avgWork} mins`;
    document.getElementById('report-weight-change').textContent = weightShiftStr;
    document.getElementById('report-bmi-change').textContent = bmiShiftStr;

    // Calculate logging compliance/progress
    // Assume 7 day target cycle
    const targetDays = 7;
    const compliancePct = Math.round(Math.min((logs.length / targetDays) * 100, 100));
    document.getElementById('report-progress-pct').textContent = `${compliancePct}%`;

    // Circumference is 251.2
    const circle = document.getElementById('report-progress-circle');
    const c = 251.2;
    const offset = c - ((compliancePct / 100) * c);
    circle.style.strokeDashoffset = offset;

    // Clinical reviews dynamic wording
    let evalText = `Client ${user.name} has completed logs for ${logs.length} distinct days in this analytics block. `;
    if (weightShift < 0 && user.goal === "Weight Loss") {
      evalText += `Your weight loss vector is highly positive showing a total reduction of ${Math.abs(weightShift)}kg. Keep maintaining targeted caloric deficit metrics.`;
    } else if (weightShift > 0 && user.goal === "Weight Gain") {
      evalText += `Your progressive hyper-caloric targets are working. Lean mass variables added a net positive weight threshold of ${weightShift}kg.`;
    } else {
      evalText += `Your physical markers are balancing. Average active workout times are logged at ${avgWork} minutes. Maintain your target routine variables to optimize results.`;
    }
    document.getElementById('report-evaluation-text').textContent = evalText;
  }

  // Trigger Print Report Dialog
  document.getElementById('btn-download-pdf').addEventListener('click', () => {
    window.print();
  });

  // SUBVIEW: PROFILE
  function renderProfileSubview() {
    const user = state.user;
    const logs = state.logs;

    const latestWeight = logs.length > 0 ? logs[logs.length - 1].weight : user.weight;
    const bmiRes = calculateBmiVal(latestWeight, user.height);

    // Sync static displays
    document.getElementById('profile-avatar-large').textContent = user.name.charAt(0).toUpperCase();
    document.getElementById('profile-display-name').textContent = user.name;
    document.getElementById('profile-display-goal').textContent = user.goal;
    document.getElementById('profile-display-gender').textContent = user.gender;
    document.getElementById('profile-display-age').textContent = `${user.age} Years`;
    document.getElementById('profile-display-height').textContent = `${user.height} cm`;
    document.getElementById('profile-display-weight').textContent = `${latestWeight.toFixed(1)} kg`;
    document.getElementById('profile-display-bmi').textContent = `${bmiRes.value} (${bmiRes.category})`;

    // Populate editing inputs
    document.getElementById('edit-name').value = user.name;
    document.getElementById('edit-age').value = user.age;
    document.getElementById('edit-gender').value = user.gender;
    document.getElementById('edit-height').value = user.height;
    document.getElementById('edit-weight').value = latestWeight;
  }

  // Submit Profile Changes
  document.getElementById('profile-edit-form').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = document.getElementById('edit-name').value;
    const age = parseInt(document.getElementById('edit-age').value);
    const gender = document.getElementById('edit-gender').value;
    const height = parseFloat(document.getElementById('edit-height').value);
    const weight = parseFloat(document.getElementById('edit-weight').value);

    // Save changes
    state.user.name = name;
    state.user.age = age;
    state.user.gender = gender;
    state.user.height = height;
    state.user.weight = weight;

    // Overwrite weight in last log or append if none exists
    if (state.logs.length > 0) {
      state.logs[state.logs.length - 1].weight = weight;
    }

    saveState();
    showToast("Profile metrics updated successfully.", "success");
    renderProfileSubview();
  });

  // SUBVIEW: SETTINGS
  function renderSettingsSubview() {
    // Populate toggles from state
    document.getElementById('settings-darkmode-toggle').checked = state.oledMode;
    document.getElementById('settings-notifications-toggle').checked = state.notificationsEnabled;
  }

  // Darkmode (OLED) Toggle Handler
  document.getElementById('settings-darkmode-toggle').addEventListener('change', (e) => {
    state.oledMode = e.target.checked;
    saveState();
    updateThemeClasses();
    showToast(state.oledMode ? "Enabled OLED Deep Black contrast." : "Restored slate-dark gradient theme.", "info");
  });

  // Notification Toggle Handler
  document.getElementById('settings-notifications-toggle').addEventListener('change', (e) => {
    state.notificationsEnabled = e.target.checked;
    saveState();
    if (state.notificationsEnabled) {
      showToast("System notifications enabled.", "info");
    }
  });

  // Simulator change password
  document.getElementById('settings-password-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const cur = document.getElementById('pwd-current').value;
    const n = document.getElementById('pwd-new').value;

    if (!cur || !n) {
      showToast("Password fields cannot be blank.", "error");
      return;
    }

    if (cur !== state.user.password) {
      showToast("Current password input is incorrect.", "error");
      return;
    }

    state.user.password = n;
    saveState();
    showToast("Password updated successfully.", "success");
    document.getElementById('pwd-current').value = '';
    document.getElementById('pwd-new').value = '';
  });

  // Clear system data
  document.getElementById('btn-delete-account').addEventListener('click', () => {
    if (confirm("WARNING: This will permanently delete all logs and restore FitTrack Pro to factory defaults. Proceed?")) {
      localStorage.removeItem('fittrack_state');
      showToast("All local database tracks cleared.", "error");
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    }
  });

  // ==========================================
  // 8. GENERAL MATH & DATE HELPERS
  // ==========================================
  function getAverageValue(arr, key) {
    if (arr.length === 0) return 0;
    const sum = arr.reduce((acc, obj) => acc + (obj[key] || 0), 0);
    return sum / arr.length;
  }

  function getTodayDateString() {
    const today = new Date();
    const yyyy = today.getFullYear();
    let mm = today.getMonth() + 1; // Month is 0-indexed
    let dd = today.getDate();

    if (mm < 10) mm = '0' + mm;
    if (dd < 10) dd = '0' + dd;

    return `${yyyy}-${mm}-${dd}`;
  }

  function formatPrettyDate(dateString) {
    const date = new Date(dateString);
    if (isNaN(date)) return dateString;
    return date.toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
    });
  }

  function formatShortDate(dateString) {
    const date = new Date(dateString);
    if (isNaN(date)) return dateString;
    return date.toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', timeZone: 'UTC'
    });
  }

  // ==========================================
  // 9. APP INITIAL RUN BOOTSTRAP
  // ==========================================
  function initApp() {
    // Initial Icons Draw
    lucide.createIcons();

    // Check Login status to route appropriately
    if (state.user && state.user.isLoggedIn) {
      navigateTo('dashboard', 'home');
    } else {
      navigateTo('landing');
    }
  }

  initApp();
});
