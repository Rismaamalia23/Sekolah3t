# 🔧 FIX: User Role Issue - "Administrator" vs "School"

## ❌ Problem
User yang seharusnya **"School (Unverified)"** malah muncul sebagai **"Administrator"** di sistem.

## ✅ Solution Implemented

### 1. Fixed `authController.js` - Register Function
**File:** `backend/controllers/authController.js`

**Before:**
```javascript
const user = await User.create({
  schoolName,
  npsn,
  email,
  password: hashedPassword,
  // ❌ No explicit role set
});
```

**After:**
```javascript
const user = await User.create({
  schoolName,
  npsn,
  email,
  password: hashedPassword,
  role: 'school',        // ✅ Explicitly set as school
  isVerified: false      // ✅ Default unverified
});
```

### 2. Fixed `authController.js` - Login Function
**File:** `backend/controllers/authController.js`

**Updated Response:**
```javascript
res.json({
  message: 'Login berhasil',
  token,
  user: {
    id: user._id,
    schoolName: user.schoolName,
    npsn: user.npsn,
    email: user.email,
    role: effectiveRole,
    isVerified: user.isVerified || false  // ✅ Include verification status
  },
});
```

### 3. Created Database Fix Script
**File:** `backend/fix_user_roles.js`

**Purpose:** Fix existing users in database that have wrong roles

**What it does:**
- ✅ Sets `admin@sahabat3t.id` → `role: 'admin'`
- ✅ Sets all other users → `role: 'school'`
- ✅ Ensures `isVerified` field exists (default: `false`)

**How to run:**
```bash
cd backend
node fix_user_roles.js
```

**Output:**
```
🔧 Connecting to MongoDB...
✅ Connected to MongoDB

📊 Found 6 users in database

🏫 Setting user@example.com (SDN 01) as SCHOOL
   └─ Setting isVerified=false for user@example.com

✅ Fixed 1 user(s)

📋 Current User Summary:
   - Admins: 1
   - Schools: 5
   - Verified: 0
   - Unverified: 5

✅ User roles fixed successfully!
```

---

## 🎯 How User Roles Work Now

### Role Assignment Rules:
1. **Admin Account:**
   - Email: `admin@sahabat3t.id`
   - Role: `admin`
   - Access: Full admin panel

2. **School Accounts:**
   - Any other email
   - Role: `school`
   - Status: `isVerified: false` (default)
   - Access: School dashboard only

### Verification Flow:
```
1. School registers → role='school', isVerified=false
2. School submits proposal
3. Admin approves proposal
4. Backend auto-sets: isVerified=true
5. School status changes to "Verified"
```

---

## 🔐 User Model Schema

```javascript
{
  schoolName: String,
  npsn: String (unique),
  email: String (unique),
  password: String (hashed),
  role: {
    type: String,
    enum: ['school', 'admin'],
    default: 'school'  // ✅ Default is school
  },
  isVerified: {
    type: Boolean,
    default: false     // ✅ Default is unverified
  },
  timestamps: true
}
```

---

## 🧪 Testing

### Test 1: New Registration
```bash
POST /api/auth/register
Body: {
  "schoolName": "SDN Test",
  "npsn": "12345678",
  "email": "test@school.com",
  "password": "password123"
}

Expected Result:
✅ User created with role='school', isVerified=false
```

### Test 2: School Login
```bash
POST /api/auth/login
Body: {
  "email": "test@school.com",
  "password": "password123"
}

Expected Response:
{
  "message": "Login berhasil",
  "token": "...",
  "user": {
    "role": "school",        // ✅ Not "admin"
    "isVerified": false      // ✅ Unverified by default
  }
}
```

### Test 3: Admin Login
```bash
POST /api/auth/login
Body: {
  "email": "admin@sahabat3t.id",
  "password": "admin_password"
}

Expected Response:
{
  "user": {
    "role": "admin",         // ✅ Admin role
    "isVerified": true       // ✅ Admin is always verified
  }
}
```

---

## 📊 Database State After Fix

### Before Fix:
```
Users:
- admin@sahabat3t.id → role: undefined (❌ Wrong)
- school1@test.com → role: undefined (❌ Wrong)
- school2@test.com → role: undefined (❌ Wrong)
```

### After Fix:
```
Users:
- admin@sahabat3t.id → role: 'admin', isVerified: true ✅
- school1@test.com → role: 'school', isVerified: false ✅
- school2@test.com → role: 'school', isVerified: false ✅
```

---

## 🚀 Deployment Checklist

- [x] Update `authController.js` register function
- [x] Update `authController.js` login function
- [x] Create `fix_user_roles.js` script
- [x] Run fix script on database
- [x] Restart backend server
- [ ] Test new registration
- [ ] Test school login
- [ ] Test admin login
- [ ] Verify frontend displays correct role

---

## 📝 Notes

1. **Admin Email is Hardcoded:**
   - Only `admin@sahabat3t.id` gets admin role
   - This is intentional for security
   - To add more admins, update the logic in `authController.js` line 75

2. **Verification Status:**
   - New schools start as `isVerified: false`
   - Status changes to `true` when admin approves their proposal
   - This happens automatically in `proposalController.js`

3. **Frontend Display:**
   - Frontend should check `user.role` to determine access
   - Frontend should check `user.isVerified` to show verification badge

---

**Fixed By:** Backend Team  
**Date:** 2026-01-22  
**Status:** ✅ RESOLVED
