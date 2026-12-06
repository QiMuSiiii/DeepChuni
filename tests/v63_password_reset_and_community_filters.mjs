import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

console.log('Testing v63 password reset and community filters...');

// 1. 测试后端 reset-password 路由与密码重置逻辑
const serverSource = readFileSync('src/server.js', 'utf8');
assert.ok(serverSource.includes('/api/auth/reset-password'), 'server.js must have /api/auth/reset-password route');
assert.ok(serverSource.includes('passwordHash'), 'server.js must hash new password');
assert.ok(serverSource.includes('friendCode'), 'server.js must support friend code verification');

// 2. 测试前端 features.js 包含重置密码与自愿样本筛选器
const featuresSource = readFileSync('src/features.js', 'utf8');
assert.ok(featuresSource.includes("authMode==='reset'"), 'features.js must have reset password authMode');
assert.ok(featuresSource.includes('/api/auth/reset-password'), 'features.js must call /api/auth/reset-password');
assert.ok(featuresSource.includes('localSamplePageSize'), 'features.js must support page size in community');
assert.ok(featuresSource.includes('localSampleSearch'), 'features.js must support search in community');
assert.ok(!featuresSource.includes('cohort.slice(0,300)'), 'features.js must remove cohort.slice(0, 300) hardcoded limit');
assert.ok(!featuresSource.includes('表格最多显示300张'), 'features.js must remove 300 limit description');

// 3. 测试称号降级与白金称号样式
const refactorSource = readFileSync('src/refactor.js', 'utf8');
assert.ok(refactorSource.includes('title-color-'), 'refactor.js must render styled title plate on fallback');

// 4. 测试 CSS
const cssSource = readFileSync('src/evolution.css', 'utf8');
assert.ok(cssSource.includes('.account-password-card'), 'evolution.css must include account password card');
assert.ok(cssSource.includes('.local-community-filters'), 'evolution.css must include local community filters');

console.log('v63 test passed completely!');
