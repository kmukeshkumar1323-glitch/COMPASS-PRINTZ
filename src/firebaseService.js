import { 
  ref, 
  uploadBytes, 
  getDownloadURL,
  deleteObject
} from 'firebase/storage';
import { 
  collection, 
  doc, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  serverTimestamp,
  getDoc,
  updateDoc,
  deleteDoc
} from 'firebase/firestore';
import { storage, db } from './firebase';

export const generateOrderId = () => {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 8);
  return `ORD-${timestamp}-${randomStr}`.toUpperCase();
};

export const uploadFile = async (file, uid, orderId) => {
  if (!file) {
    throw new Error('No file provided for upload');
  }

  if (!uid) {
    throw new Error('User ID is required for file upload');
  }

  if (!orderId) {
    throw new Error('Order ID is required for file upload');
  }

  const fileExtension = file.name.split('.').pop();
  const filePath = `orders/${uid}/${orderId}/${file.name}`;
  const storageRef = ref(storage, filePath);

  // Set metadata to force download
  const metadata = {
    contentDisposition: `attachment; filename="${file.name}"`,
    contentType: file.type
  };

  try {
    const snapshot = await uploadBytes(storageRef, file, metadata);
    const downloadURL = await getDownloadURL(snapshot.ref);
    
    return {
      success: true,
      fileURL: downloadURL,
      filePath: filePath,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type
    };
  } catch (error) {
    console.error('Error uploading file:', error);
    throw error;
  }
};

export const createOrder = async (orderData) => {
  const { 
    uid, 
    colorOrBW, 
    paperSize, 
    sheetType = 'Plain', 
    numberOfPages, 
    numberOfCopies, 
    price, 
    file, 
    fileName 
  } = orderData;

  if (!uid) {
    throw new Error('User ID is required to create an order');
  }

  if (!colorOrBW || !paperSize || !numberOfPages || !numberOfCopies) {
    throw new Error('Missing required order details');
  }

  const orderId = generateOrderId();

  let fileURL = null;
  let filePath = null;

  if (file) {
    try {
      const uploadResult = await uploadFile(file, uid, orderId);
      fileURL = uploadResult.fileURL;
      filePath = uploadResult.filePath;
    } catch (error) {
      console.error('File upload failed:', error);
      throw new Error('Failed to upload file. Order not created.');
    }
  }

  const orderDoc = {
    orderId,
    userId: uid,
    colorOrBW,
    paperSize,
    sheetType,
    numberOfPages: parseInt(numberOfPages),
    numberOfCopies: parseInt(numberOfCopies),
    price: parseFloat(price),
    fileName: fileName || (file ? file.name : null),
    fileURL,
    filePath,
    status: 'Pending',
    progress: 0,
    address: orderData.address || '',
    phone: orderData.phone || '',
    paymentStatus: orderData.paymentStatus || 'Pending',
    paymentMethod: orderData.paymentMethod || null,
    paymentTransactionId: orderData.paymentTransactionId || null,
    razorpayOrderId: orderData.razorpayOrderId || null,
    razorpaySignature: orderData.razorpaySignature || null,
    isBulkOrder: false,
    bulkOrderId: null,
    createdAt: serverTimestamp()
  };

  try {
    const ordersRef = collection(db, 'users', uid, 'orders');
    const docRef = await addDoc(ordersRef, orderDoc);
    
    return {
      success: true,
      orderId,
      docId: docRef.id,
      ...orderDoc
    };
  } catch (error) {
    console.error('Error creating order:', error);
    throw error;
  }
};

export const getUserOrders = async (uid) => {
  if (!uid) {
    throw new Error('User ID is required to fetch orders');
  }

  try {
    const ordersRef = collection(db, 'users', uid, 'orders');
    const q = query(ordersRef, orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);

    const orders = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      orders.push({
        id: data.orderId || doc.id,
        docId: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate?.() || new Date()
      });
    });

    return {
      success: true,
      orders,
      count: orders.length
    };
  } catch (error) {
    console.error('Error fetching user orders:', error);
    throw error;
  }
};

export const getAllOrders = async () => {
  try {
    const allOrders = [];
    
    const usersRef = collection(db, 'users');
    const usersSnapshot = await getDocs(usersRef);

    for (const userDoc of usersSnapshot.docs) {
      const uid = userDoc.id;
      const ordersRef = collection(db, 'users', uid, 'orders');
      const ordersQuery = query(ordersRef, orderBy('createdAt', 'desc'));
      const ordersSnapshot = await getDocs(ordersQuery);

      ordersSnapshot.forEach((orderDoc) => {
        const data = orderDoc.data();
        allOrders.push({
          id: data.orderId || orderDoc.id,
          docId: orderDoc.id,
          userId: uid,
          userEmail: userDoc.data().email || 'Unknown',
          userName: userDoc.data().displayName || userDoc.data().email || 'Unknown',
          ...data,
          createdAt: data.createdAt?.toDate?.() || new Date()
        });
      });
    }

    allOrders.sort((a, b) => b.createdAt - a.createdAt);

    return {
      success: true,
      orders: allOrders,
      count: allOrders.length
    };
  } catch (error) {
    console.error('Error fetching all orders:', error);
    throw error;
  }
};

// --- Cart Services ---

export const addToCart = async (cartItem) => {
  const { 
    uid, 
    colorOrBW, 
    paperSize, 
    sheetType = 'Plain', 
    numberOfPages, 
    numberOfCopies, 
    price, 
    file, 
    fileName 
  } = cartItem;

  if (!uid) throw new Error('User ID is required');
  
  // We need to upload the file to storage first, just like in createOrder
  // But we use a 'cart' folder instead of 'orders'
  const cartId = `CART-${Date.now().toString(36)}`.toUpperCase();
  
  let fileURL = null;
  let filePath = null;

  if (file) {
    const storagePath = `cart/${uid}/${cartId}/${file.name}`;
    const storageRef = ref(storage, storagePath);
    const metadata = {
      contentDisposition: `attachment; filename="${file.name}"`,
      contentType: file.type
    };

    const snapshot = await uploadBytes(storageRef, file, metadata);
    fileURL = await getDownloadURL(snapshot.ref);
    filePath = storagePath;
  }

  const cartDoc = {
    cartId,
    colorOrBW,
    paperSize,
    sheetType,
    numberOfPages: parseInt(numberOfPages),
    numberOfCopies: parseInt(numberOfCopies),
    price: parseFloat(price),
    fileName: fileName || (file ? file.name : null),
    fileURL,
    filePath,
    createdAt: serverTimestamp()
  };

  try {
    const cartRef = collection(db, 'users', uid, 'cart');
    const docRef = await addDoc(cartRef, cartDoc);
    return { success: true, docId: docRef.id, ...cartDoc };
  } catch (error) {
    console.error('Error adding to cart:', error);
    throw error;
  }
};

export const getCart = async (uid) => {
  if (!uid) throw new Error('User ID is required');

  try {
    const cartRef = collection(db, 'users', uid, 'cart');
    const q = query(cartRef, orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);

    const cartItems = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      cartItems.push({
        docId: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate?.() || new Date()
      });
    });

    return { success: true, items: cartItems, count: cartItems.length };
  } catch (error) {
    console.error('Error fetching cart:', error);
    throw error;
  }
};

export const removeFromCart = async (uid, docId) => {
  if (!uid || !docId) throw new Error('User ID and Document ID are required');

  try {
    const docRef = doc(db, 'users', uid, 'cart', docId);
    await deleteDoc(docRef);
    return { success: true };
  } catch (error) {
    console.error('Error removing from cart:', error);
    throw error;
  }
};

export const clearCart = async (uid) => {
  if (!uid) throw new Error('User ID is required');

  try {
    const cartRef = collection(db, 'users', uid, 'cart');
    const querySnapshot = await getDocs(cartRef);
    
    const deletePromises = querySnapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(deletePromises);
    
    return { success: true };
  } catch (error) {
    console.error('Error clearing cart:', error);
    throw error;
  }
};

export const checkoutCart = async (uid, address, phone, paymentData = {}) => {
  if (!uid) throw new Error('User ID is required');

  try {
    const { items } = await getCart(uid);
    if (items.length === 0) throw new Error('Cart is empty');

    const bulkOrderId = `BULK-${Date.now().toString(36)}`.toUpperCase();
    const orderPromises = items.map(async (item) => {
      const orderId = generateOrderId();
      
      // We need to move the file from 'cart' storage to 'orders' storage?
      // Actually, we can just reuse the fileURL and filePath from the cart item
      // to avoid re-uploading, but usually it's cleaner to have it in the orders path.
      // For simplicity, let's just reuse the existing fileURL/filePath but label it.

      const orderDoc = {
        orderId,
        bulkOrderId,
        userId: uid,
        colorOrBW: item.colorOrBW,
        paperSize: item.paperSize,
        sheetType: item.sheetType || 'Plain',
        numberOfPages: item.numberOfPages,
        numberOfCopies: item.numberOfCopies,
        price: item.price,
        fileName: item.fileName,
        fileURL: item.fileURL,
        filePath: item.filePath,
        status: 'Pending',
        progress: 0,
        address,
        phone,
        paymentStatus: paymentData.paymentStatus || 'Pending',
        paymentMethod: paymentData.paymentMethod || null,
        paymentTransactionId: paymentData.paymentTransactionId || null,
        razorpayOrderId: paymentData.razorpayOrderId || null,
        razorpaySignature: paymentData.razorpaySignature || null,
        isBulkOrder: true,
        createdAt: serverTimestamp()
      };

      const ordersRef = collection(db, 'users', uid, 'orders');
      return addDoc(ordersRef, orderDoc);
    });

    await Promise.all(orderPromises);
    await clearCart(uid);
    
    return { success: true, bulkOrderId };
  } catch (error) {
    console.error('Error during checkout:', error);
    throw error;
  }
};

export const updateOrderStatus = async (userId, orderDocId, newStatus, progress, deliveryInfo = {}) => {
  if (!userId || !orderDocId) {
    throw new Error('User ID and Order Doc ID are required');
  }

  try {
    const orderRef = doc(db, 'users', userId, 'orders', orderDocId);
    const updateData = {
      status: newStatus,
      progress: progress,
      updatedAt: serverTimestamp(),
      ...deliveryInfo
    };
    
    await updateDoc(orderRef, updateData);

    return { success: true };
  } catch (error) {
    console.error('Error updating order status:', error);
    throw error;
  }
};

export const updateOrderPayment = async (userId, orderDocId, paymentData) => {
  if (!userId || !orderDocId) {
    throw new Error('User ID and Order Doc ID are required');
  }

  try {
    const orderRef = doc(db, 'users', userId, 'orders', orderDocId);
    const updateData = {
      ...paymentData,
      updatedAt: serverTimestamp()
    };
    
    await updateDoc(orderRef, updateData);
    return { success: true };
  } catch (error) {
    console.error('Error updating order payment:', error);
    throw error;
  }
};

export const updateBulkOrderPayment = async (userId, bulkOrderId, paymentData) => {
  if (!userId || !bulkOrderId) {
    throw new Error('User ID and Bulk Order ID are required');
  }

  try {
    const ordersRef = collection(db, 'users', userId, 'orders');
    const q = query(ordersRef, where('bulkOrderId', '==', bulkOrderId));
    const querySnapshot = await getDocs(q);

    const updatePromises = querySnapshot.docs.map(doc => 
      updateDoc(doc.ref, {
        ...paymentData,
        updatedAt: serverTimestamp()
      })
    );

    await Promise.all(updatePromises);
    return { success: true, count: querySnapshot.size };
  } catch (error) {
    console.error('Error updating bulk order payment:', error);
    throw error;
  }
};

export const validateOrderInput = (orderData) => {
  const errors = [];

  if (!orderData.uid) {
    errors.push('User must be logged in to place an order');
  }

  if (!orderData.colorOrBW) {
    errors.push('Print type (Color or Black & White) is required');
  }

  if (!orderData.paperSize) {
    errors.push('Paper size is required');
  }

  if (!orderData.sheetType) {
    errors.push('Sheet type (Plain, Matte or Gloss) is required');
  }

  if (!orderData.numberOfPages || orderData.numberOfPages < 1) {
    errors.push('Number of pages must be at least 1');
  }

  if (!orderData.numberOfCopies || orderData.numberOfCopies < 1) {
    errors.push('Number of copies must be at least 1');
  }

  if (orderData.price === undefined || orderData.price < 0) {
    errors.push('Invalid price');
  }

  if (!orderData.fileName && !orderData.file) {
    errors.push('A file must be uploaded');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

export const getAllUsers = async () => {
  try {
    const usersRef = collection(db, 'users');
    const querySnapshot = await getDocs(usersRef);

    const users = [];
    for (const userDoc of querySnapshot.docs) {
      const data = userDoc.data();
      const uid = userDoc.id;
      
      // Get stats for this user
      const ordersRef = collection(db, 'users', uid, 'orders');
      const ordersSnapshot = await getDocs(ordersRef);
      
      let totalSpent = 0;
      ordersSnapshot.forEach(order => {
        totalSpent += (order.data().price || 0);
      });

      users.push({
        uid,
        ...data,
        totalOrders: ordersSnapshot.size,
        totalSpent,
        createdAt: data.createdAt?.toDate?.() || data.createdAt || new Date()
      });
    }

    return {
      success: true,
      users,
      count: users.length
    };
  } catch (error) {
    console.error('Error fetching all users:', error);
    throw error;
  }
};

export const deleteUserAccount = async (uid) => {
  if (!uid) throw new Error('User ID is required');
  try {
    // 1. Delete user document
    const userRef = doc(db, 'users', uid);
    await deleteDoc(userRef);

    // Note: This only deletes the Firestore profile. 
    // To delete the Auth account, it must be done from Firebase Console 
    // or via a Cloud Function (Admin SDK) for security reasons.
    
    return { success: true };
  } catch (error) {
    console.error('Error deleting user:', error);
    throw error;
  }
};

// Per-page pricing model: size -> print type -> sheet type -> price.
// Matte/Gloss are only defined for A1/A2/A3, so A0/A4 only offer Plain.
export const DEFAULT_PRICING = {
  A0: {
    Color: { Plain: 230 },
    'Black & White': { Plain: 160 }
  },
  A1: {
    Color: { Plain: 135, Matte: 210, Gloss: 480 },
    'Black & White': { Plain: 85, Matte: 160, Gloss: 400 }
  },
  A2: {
    Color: { Plain: 85, Matte: 160, Gloss: 320 },
    'Black & White': { Plain: 65, Matte: 130, Gloss: 250 }
  },
  A3: {
    Color: { Plain: 30, Matte: 50, Gloss: 80 },
    'Black & White': { Plain: 20, Matte: 50, Gloss: 60 }
  },
  A4: {
    Color: { Plain: 10 },
    'Black & White': { Plain: 8 }
  }
};

export const SUPPORTED_PAPER_SIZES = ['A0', 'A1', 'A2', 'A3', 'A4'];
export const SUPPORTED_PRINT_TYPES = ['Black & White', 'Color'];
export const SUPPORTED_SHEET_TYPES = ['Plain', 'Matte', 'Gloss'];

// A combo is "available" when the default config defines a price for it.
// Availability is fixed by the chart, so it is not editable from the admin panel.
export const isSheetTypeAvailable = (paperSize, colorOrBW, sheetType) =>
  DEFAULT_PRICING?.[paperSize]?.[colorOrBW]?.[sheetType] !== undefined;

export const getAvailableSheetTypes = (paperSize, colorOrBW) =>
  SUPPORTED_SHEET_TYPES.filter((sheet) => isSheetTypeAvailable(paperSize, colorOrBW, sheet));

export const getPerPageRate = (paperSize, colorOrBW, sheetType = 'Plain', pricingConfig) => {
  const prices = pricingConfig || DEFAULT_PRICING;
  return prices?.[paperSize]?.[colorOrBW]?.[sheetType] ?? 0;
};

const cloneDefaults = () => JSON.parse(JSON.stringify(DEFAULT_PRICING));

const mergePricing = (data) => {
  const merged = cloneDefaults();
  if (!data) return merged;
  for (const size of SUPPORTED_PAPER_SIZES) {
    for (const color of SUPPORTED_PRINT_TYPES) {
      const storedSheets = data?.[size]?.[color];
      if (!storedSheets || typeof storedSheets !== 'object') continue;
      for (const sheet of SUPPORTED_SHEET_TYPES) {
        // Only override combos that exist in the defaults (i.e. available)
        if (merged[size][color][sheet] === undefined) continue;
        const value = Number(storedSheets[sheet]);
        if (Number.isFinite(value)) merged[size][color][sheet] = value;
      }
    }
  }
  return merged;
};

export const getPricingConfig = async () => {
  try {
    const docRef = doc(db, 'system', 'pricing');
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return { success: true, pricing: mergePricing(snap.data()), fromFirestore: true };
    }
    const setRef = doc(db, 'system', 'pricing');
    const writeData = cloneDefaults();
    writeData.updatedAt = serverTimestamp();
    try {
      const { setDoc } = await import('firebase/firestore');
      await setDoc(setRef, writeData);
    } catch (e) {
      console.warn('[getPricingConfig] seed setDoc failed, returning defaults anyway:', e.message || e);
    }
    return { success: true, pricing: cloneDefaults(), fromFirestore: false, seeded: true };
  } catch (error) {
    console.error('[getPricingConfig] error, returning defaults:', error);
    return { success: false, pricing: cloneDefaults(), fromFirestore: false, error: error.message || String(error) };
  }
};

export const updatePricingConfig = async (newPricing) => {
  if (!newPricing || typeof newPricing !== 'object') {
    throw new Error('Pricing config is required');
  }

  const payload = {};
  for (const size of SUPPORTED_PAPER_SIZES) {
    payload[size] = {};
    for (const color of SUPPORTED_PRINT_TYPES) {
      payload[size][color] = {};
      for (const sheet of SUPPORTED_SHEET_TYPES) {
        if (!isSheetTypeAvailable(size, color, sheet)) continue;
        const value = newPricing?.[size]?.[color]?.[sheet];
        if (value === undefined || value === null || Number.isNaN(Number(value))) {
          throw new Error(`Missing or invalid price for ${size} / ${color} / ${sheet}`);
        }
        if (Number(value) < 0) {
          throw new Error(`Price for ${size} / ${color} / ${sheet} cannot be negative`);
        }
        payload[size][color][sheet] = Number(value);
      }
    }
  }

  try {
    const docRef = doc(db, 'system', 'pricing');
    payload.updatedAt = serverTimestamp();
    const { setDoc } = await import('firebase/firestore');
    await setDoc(docRef, payload);
    return { success: true, pricing: payload };
  } catch (error) {
    console.error('[updatePricingConfig] error:', error);
    throw error;
  }
};

export const calculatePrice = (
  paperSize,
  colorOrBW,
  numberOfPages,
  numberOfCopies,
  pricingConfig,
  sheetType = 'Plain'
) => {
  const pricePerPage = getPerPageRate(paperSize, colorOrBW, sheetType, pricingConfig);
  return pricePerPage * (Number(numberOfPages) || 0) * (Number(numberOfCopies) || 0);
};

// Promo codes are stored in a single system doc: system/promoCodes
const normalizePromoCode = (code) => String(code || '').trim().toUpperCase();

const normalizeDiscount = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || n > 100) return null;
  return Math.round(n * 100) / 100;
};

export const getPromoCodes = async () => {
  try {
    const docRef = doc(db, 'system', 'promoCodes');
    const snap = await getDoc(docRef);
    if (!snap.exists()) return { success: true, codes: [] };
    const data = snap.data();
    const codes = Array.isArray(data?.codes) ? data.codes : [];
    return { success: true, codes };
  } catch (error) {
    console.error('[getPromoCodes] error:', error);
    return { success: false, codes: [], error: error.message || String(error) };
  }
};

export const updatePromoCodes = async (codes) => {
  if (!Array.isArray(codes)) {
    throw new Error('Promo codes must be an array');
  }

  const seen = new Set();
  const cleaned = codes.map((c) => {
    const code = normalizePromoCode(c.code);
    if (!code) throw new Error('Promo code cannot be empty');
    if (seen.has(code)) throw new Error(`Duplicate promo code: ${code}`);
    seen.add(code);

    const discountPercentage = normalizeDiscount(c.discountPercentage);
    if (discountPercentage === null) {
      throw new Error(`Discount for ${code} must be between 1 and 100`);
    }

    return {
      code,
      discountPercentage,
      active: c.active !== false,
      createdAt: Number(c.createdAt) || Date.now()
    };
  });

  try {
    const docRef = doc(db, 'system', 'promoCodes');
    const { setDoc } = await import('firebase/firestore');
    await setDoc(docRef, { codes: cleaned, updatedAt: serverTimestamp() });
    return { success: true, codes: cleaned };
  } catch (error) {
    console.error('[updatePromoCodes] error:', error);
    throw error;
  }
};

export const validatePromoCode = async (code) => {
  const cleaned = normalizePromoCode(code);
  if (!cleaned) return { valid: false, error: 'Enter a promo code' };

  try {
    const { codes } = await getPromoCodes();
    const match = codes.find((c) => normalizePromoCode(c.code) === cleaned);
    if (!match) return { valid: false, error: 'Invalid promo code' };
    if (match.active === false) return { valid: false, error: 'This promo code is no longer active' };

    const discountPercentage = Number(match.discountPercentage);
    if (!Number.isFinite(discountPercentage) || discountPercentage <= 0) {
      return { valid: false, error: 'This promo code has no discount' };
    }

    return { valid: true, code: normalizePromoCode(match.code), discountPercentage };
  } catch (error) {
    console.error('[validatePromoCode] error:', error);
    return { valid: false, error: 'Could not verify promo code. Please try again.' };
  }
};

export const deleteFileFromStorage = async (filePath) => {
  if (!filePath) {
    throw new Error('File path is required for deletion');
  }
  try {
    const storageRef = ref(storage, filePath);
    await deleteObject(storageRef);
    return { success: true };
  } catch (error) {
    console.error('Error deleting file from storage:', error);
    throw error;
  }
};

export const deleteOrderRecord = async (uid, docId) => {
  if (!uid || !docId) {
    throw new Error('User ID and Document ID are required to delete an order record');
  }

  try {
    const orderRef = doc(db, 'users', uid, 'orders', docId);
    await deleteDoc(orderRef);
    return { success: true };
  } catch (error) {
    console.error('Error deleting order record from Firestore:', error);
    throw error;
  }
};

export const hideOrderFromRepository = async (uid, docId) => {
  if (!uid || !docId) {
    throw new Error('User ID and Document ID are required to hide an order record');
  }

  try {
    const orderRef = doc(db, 'users', uid, 'orders', docId);
    await updateDoc(orderRef, {
      hiddenInRepository: true,
      updatedAt: serverTimestamp()
    });
    return { success: true };
  } catch (error) {
    console.error('Error hiding order record in Firestore:', error);
    throw error;
  }
};
