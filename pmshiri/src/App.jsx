import { useEffect, useMemo, useRef, useState } from 'react'
import {
  acceptSessionFromUrl,
  completeBuyerOrderRequest,
  completeSellerDelivery,
  fetchAdminOrderItems,
  fetchAdminOrders,
  fetchAdminProducts,
  fetchAdminProfiles,
  fetchBuyerOrderReviews,
  fetchBuyerPlatformReviews,
  createPendingProduct,
  createOrderRequests,
  cancelBuyerOrderRequest,
  deleteBuyerOrderRequest,
  deleteSellerProduct,
  fetchBuyerOrderItems,
  fetchBuyerOrders,
  fetchCurrentProfile,
  fetchOrderTracking,
  fetchPlatformRatingSummary,
  fetchPublicProducts,
  fetchSellerOrderItems,
  fetchSellerOrders,
  fetchSellerProducts,
  getAccessToken,
  registerWithEmail,
  requestPasswordReset,
  restoreSession,
  signInWithEmail,
  signOut,
  supabaseConfigured,
  updatePassword,
  updateAdminProductStatus,
  updateAdminAccount,
  submitBuyerOrderReview,
  submitPlatformReview,
  uploadListingAssets,
  respondToSellerOrder,
  startSellerDelivery,
  markSellerDeliveryHalfway,
  verifyEmailToken,
} from './lib/supabase'
import './App.css'

const products = [
  {
    id: 'sunlit-meadow',
    category: 'artworks',
    type: 'Original artwork',
    typeHi: 'मूल कलाकृति',
    name: 'Sunlit Meadow',
    nameHi: 'धूप वाला मैदान',
    description: 'A cheerful hand-painted landscape in warm watercolor tones.',
    descriptionHi: 'गर्म वॉटरकलर रंगों में हाथ से बनाया गया एक सुंदर प्राकृतिक दृश्य।',
    price: 480,
    rating: null,
    image: '/illustrations/artwork.svg',
    imageAlt: 'Colorful framed landscape painting',
    format: 'Physical',
    formatHi: 'भौतिक',
    popular: 96,
  },
  {
    id: 'botanical-study',
    category: 'artworks',
    type: 'Pencil drawing',
    typeHi: 'पेंसिल ड्राइंग',
    name: 'Botanical Study',
    nameHi: 'वनस्पति चित्र',
    description: 'A detailed graphite study of leaves, made for curious nature lovers.',
    descriptionHi: 'प्रकृति प्रेमियों के लिए पत्तियों का बारीक ग्रेफाइट चित्र।',
    price: 320,
    rating: null,
    image: '/illustrations/studio.svg',
    imageAlt: 'Artist sketching a botanical drawing',
    format: 'Physical',
    formatHi: 'भौतिक',
    popular: 82,
  },
  {
    id: 'biology-revision',
    category: 'notes',
    type: 'Study notes · PDF',
    typeHi: 'अध्ययन नोट्स · PDF',
    name: 'Biology, made simple',
    nameHi: 'आसान जीव विज्ञान',
    description: 'Illustrated revision sheets covering cells, systems, and key terms.',
    descriptionHi: 'कोशिकाओं, अंग प्रणालियों और मुख्य शब्दों के सचित्र रिविज़न नोट्स।',
    price: 89,
    rating: null,
    image: '/illustrations/notes.svg',
    imageAlt: 'Colorful study notes and textbooks',
    format: 'Digital',
    formatHi: 'डिजिटल',
    popular: 143,
  },
  {
    id: 'math-formula-book',
    category: 'notes',
    type: 'Formula guide · PDF',
    typeHi: 'सूत्र गाइड · PDF',
    name: 'The formula book',
    nameHi: 'सूत्रों की किताब',
    description: 'A tidy, student-friendly collection of essential maths formulas.',
    descriptionHi: 'ज़रूरी गणितीय सूत्रों का साफ़-सुथरा, छात्र-अनुकूल संग्रह।',
    price: 59,
    rating: null,
    image: '/illustrations/notes.svg',
    imageAlt: 'Maths equations written in a notebook',
    format: 'Digital',
    formatHi: 'डिजिटल',
    popular: 117,
  },
  {
    id: 'solar-system',
    category: 'projects',
    type: 'Science project',
    typeHi: 'विज्ञान परियोजना',
    name: 'Solar system model',
    nameHi: 'सौर मंडल मॉडल',
    description: 'A colorful, classroom-ready solar system model with a simple guide.',
    descriptionHi: 'सरल गाइड के साथ कक्षा के लिए रंगीन सौर मंडल मॉडल।',
    price: 650,
    rating: null,
    image: '/illustrations/projects.svg',
    imageAlt: 'Planets and stars in a colorful solar system',
    format: 'Physical',
    formatHi: 'भौतिक',
    popular: 73,
  },
  {
    id: 'water-cycle',
    category: 'projects',
    type: 'Project chart',
    typeHi: 'परियोजना चार्ट',
    name: 'The water cycle',
    nameHi: 'जल चक्र',
    description: 'A hand-illustrated chart that makes the water cycle easy to follow.',
    descriptionHi: 'जल चक्र को आसानी से समझाने वाला हाथ से बनाया गया चार्ट।',
    price: 210,
    rating: null,
    image: '/illustrations/projects.svg',
    imageAlt: 'Waves rolling onto a bright sandy shore',
    format: 'Physical',
    formatHi: 'भौतिक',
    popular: 88,
  },
]

function mapPublicProduct(row) {
  const categoryImages = {
    artworks: products[0].image,
    notes: products[2].image,
    projects: products[4].image,
  }
  return {
    id: row.id,
    category: row.category,
    type: row.item_type === 'digital' ? 'Digital product' : 'Physical product',
    typeHi: row.item_type === 'digital' ? 'डिजिटल उत्पाद' : 'भौतिक उत्पाद',
    name: row.name,
    nameHi: row.name,
    description: row.description,
    descriptionHi: row.description,
    price: Number(row.price),
    rating: null,
    image: row.preview_url || categoryImages[row.category] || products[0].image,
    imageAlt: row.name,
    format: row.item_type === 'digital' ? 'Digital' : 'Physical',
    formatHi: row.item_type === 'digital' ? 'डिजिटल' : 'भौतिक',
    popular: 0,
    createdAt: row.created_at,
  }
}

function hasCoordinates(latitude, longitude) {
  return latitude !== null && latitude !== undefined
    && longitude !== null && longitude !== undefined
    && Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude))
}

function getTrackingRouteUrl(sellerLatitude, sellerLongitude, destinationLatitude, destinationLongitude) {
  return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${sellerLatitude}%2C${sellerLongitude}%3B${destinationLatitude}%2C${destinationLongitude}`
}

async function fetchDrivingRoute(startLatitude, startLongitude, endLatitude, endLongitude) {
  const coordinates = `${startLongitude},${startLatitude};${endLongitude},${endLatitude}`
  const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=false`)
  const result = await response.json()
  if (!response.ok || result.code !== 'Ok' || !result.routes?.[0]?.geometry?.coordinates?.length) {
    throw new Error('The driving route is temporarily unavailable.')
  }
  return result.routes[0]
}

function getRouteChart(coordinates, sellerLatitude, sellerLongitude) {
  if (!coordinates?.length) return null
  const longitudes = coordinates.map(([longitude]) => longitude)
  const latitudes = coordinates.map(([, latitude]) => latitude)
  const minLongitude = Math.min(...longitudes)
  const maxLongitude = Math.max(...longitudes)
  const minLatitude = Math.min(...latitudes)
  const maxLatitude = Math.max(...latitudes)
  const longitudeRange = Math.max(maxLongitude - minLongitude, 0.00001)
  const latitudeRange = Math.max(maxLatitude - minLatitude, 0.00001)
  const project = (longitude, latitude) => ({
    x: 28 + ((longitude - minLongitude) / longitudeRange) * 944,
    y: 272 - ((latitude - minLatitude) / latitudeRange) * 244,
  })
  const points = coordinates.map(([longitude, latitude]) => project(longitude, latitude))
  const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ')
  let totalDistance = 0
  let distanceToSeller = 0
  let nearestDistance = Infinity
  let nearestIndex = 0
  for (let index = 0; index < coordinates.length; index += 1) {
    const [longitude, latitude] = coordinates[index]
    const distance = haversineDistance(sellerLatitude, sellerLongitude, latitude, longitude)
    if (distance < nearestDistance) {
      nearestDistance = distance
      nearestIndex = index
    }
    if (index > 0) {
      const [previousLongitude, previousLatitude] = coordinates[index - 1]
      const segmentDistance = haversineDistance(previousLatitude, previousLongitude, latitude, longitude)
      totalDistance += segmentDistance
      if (index <= nearestIndex) distanceToSeller = totalDistance
    }
  }
  const progress = totalDistance > 0 ? Math.min(1, Math.max(0, distanceToSeller / totalDistance)) : 0
  const routeMarker = points[nearestIndex]
  const destination = points[points.length - 1]
  const start = points[0]
  const checkpoints = [0.25, 0.5, 0.75].map((fraction) => points[Math.round((points.length - 1) * fraction)])
  const progressPath = points.slice(0, nearestIndex + 1)
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ')
  return { path, progressPath, routeMarker, destination, start, checkpoints, progress }
}

function haversineDistance(latitudeA, longitudeA, latitudeB, longitudeB) {
  const radians = (degrees) => (degrees * Math.PI) / 180
  const latitudeDifference = radians(latitudeB - latitudeA)
  const longitudeDifference = radians(longitudeB - longitudeA)
  const distance = Math.sin(latitudeDifference / 2) ** 2
    + Math.cos(radians(latitudeA)) * Math.cos(radians(latitudeB)) * Math.sin(longitudeDifference / 2) ** 2
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(distance), Math.sqrt(1 - distance))
}

function getDaysUntilDelivery(value) {
  if (!value) return null
  const deliveryDate = new Date(`${String(value).slice(0, 10)}T00:00:00`)
  if (Number.isNaN(deliveryDate.getTime())) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.max(0, Math.ceil((deliveryDate.getTime() - today.getTime()) / 86_400_000))
}

function toLocalDateTimeInput(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

function formatTravelDuration(seconds, language) {
  const minutes = Math.max(1, Math.ceil(seconds / 60))
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  const hourLabel = language === 'hi' ? 'घंटे' : 'h'
  const minuteLabel = language === 'hi' ? 'मिनट' : 'min'
  if (hours === 0) return `${minutes} ${minuteLabel}`
  return `${hours} ${hourLabel}${remainingMinutes ? ` ${remainingMinutes} ${minuteLabel}` : ''}`
}

const copy = {
  en: {
    navHome: 'Home', navExplore: 'Explore', navSell: 'Sell with us', signIn: 'Sign in',
    cart: 'Cart', tagline: 'Your Talent. Your Creation. Your Earning.',
    hindiTagline: 'हुनर को पहचान, पहचान को कमाई!', intro: 'A little creativity goes a long way.',
    introText: 'A thoughtful marketplace for the things students make, learn, and love.',
    madeByStudents: 'Made by students', thoughtfullyFound: 'Thoughtfully found',
    cashOnDeliveryOrders: 'Cash on delivery',
    buyProducts: 'Explore the marketplace', buyDesc: 'Find one-of-a-kind art, helpful notes, and brilliant school projects.',
    startSelling: 'Share what you make', sellDesc: 'Give your creativity a home. Your next customer is already looking.',
    browse: 'Browse products', listProducts: 'List your products', categoryEyebrow: 'A good place to start',
    categoryTitle: 'Find your next favorite thing.', categoryText: 'Made by students, for curious minds.',
    artworks: 'Artworks', artworksDesc: 'Original paintings, drawings, and handmade pieces.',
    notes: 'Notes', notesDesc: 'Clear, useful study notes and revision guides.',
    projects: 'Projects', projectsDesc: 'School projects, science models, and creative charts.',
    featured: 'A few things we love', viewAll: 'See everything', search: 'Search art, notes, projects…',
    sortPopular: 'Most loved', sortNewest: 'Newest first', sortLow: 'Price: low to high', sortHigh: 'Price: high to low',
    allCategories: 'All categories', verified: 'Reviewed', digital: 'Digital', physical: 'Physical',
    addCart: 'Add to cart', buyNow: 'Buy now', details: 'View details', noResults: 'Nothing found just yet.',
    noResultsText: 'Try another search or choose a different category.',
    detailsTitle: 'A closer look', productDetails: 'Product details', category: 'Category',
    productType: 'Product type', availability: 'Availability', available: 'Available',
    secureNote: 'Your delivery details stay private until the seller accepts.',
    cartTitle: 'Your cart', cartEmpty: 'Your cart is waiting for something lovely.',
    cartEmptyText: 'Explore student-made finds and add a favorite to get started.',
    continueShopping: 'Keep exploring', subtotal: 'Subtotal', shipping: 'Shipping',
    shownAtCheckout: 'Arranged with the seller', total: 'Total', checkout: 'Continue to checkout',
    remove: 'Remove', checkoutTitle: 'A few details, then checkout', orderSummary: 'Order summary',
    fullName: 'Full name', email: 'Email address', phone: 'Mobile number',
    address: 'Street address', district: 'District', city: 'City or village', postal: 'Postal code',
    useLocation: 'Use my current location', locationOptional: 'Optional. Saved with your order; the seller can see it after accepting, and it may be shared with OpenStreetMap.',
    locationAdded: 'Current location added', locationUnavailable: 'Location is unavailable. You can still enter your address manually.',
    locationPermissionDenied: 'Location permission was denied. You can still enter your address manually.',
    locationAccuracy: 'GPS accuracy', orderId: 'Order ID', contactDetails: 'Delivery contact',
    trackOrder: 'Track this order', hideTracking: 'Hide tracking', cancelOrder: 'Cancel order',
    deleteOrder: 'Delete order', deleteOrderConfirm: 'Permanently delete this order from your history?',
    orderDeleted: 'Order deleted from your history.',
    viewOrder: 'View order',
    cancelOrderConfirm: 'Cancel this order before it is dispatched?', orderCancelled: 'Your order was cancelled.',
    cancelledByBuyer: 'Cancelled by buyer', buyerCancelledNotice: 'The buyer cancelled this order.',
    orderAcceptedNotice: 'The seller accepted your order.', orderDeclinedNotice: 'The seller declined your order.',
    orderAcceptedSuccessTitle: 'Order accepted successfully',
    orderAcceptedSuccessText: 'The seller accepted your request. Delivery updates will appear here.',
    orderShippedNotice: 'Your order is on the way.', orderDeliveredNotice: 'Your order was delivered. Confirm when you have received it.',
    orderHalfwayNotice: 'The seller has marked your order halfway to you.',
    orderComplete: 'Order complete', completeOrder: 'Confirm order received', orderCompleteSuccess: 'Your order is now complete.',
    orderCompleteSuccessText: 'You confirmed that you received this order. Thank you for shopping with Artrekha.',
    buyerCompletedSuccessTitle: 'Delivery confirmed by buyer',
    buyerCompletedSuccessText: 'The buyer confirmed receipt. This order is now complete.',
    buyerCompletedNotice: 'The buyer confirmed this order as complete.', deliveryRoute: 'Delivery route',
    distanceRemaining: 'Approx. distance remaining', routeProgress: 'Route progress',
    estimatedArrival: 'Approx. drive time', deliveryBy: 'Seller estimate',
    deliveryIn: 'Expected in', arrivesToday: 'Expected today', routeStarted: 'Delivery started',
    day: 'day', days: 'days',
    routeMoving: 'On the way', routeHalfway: 'About halfway there', routeAlmostThere: 'Almost there',
    waitingForRoute: 'Tracking will begin when the seller shares the first location.',
    routeUnavailable: 'Road route is temporarily unavailable. Location updates will continue.',
    routePrivacyNote: 'Opening live road directions sends the route endpoints to the public routing service.',
    deliveryEstimatePending: 'The seller will handle delivery; contact them for an update.',
    deliveryEtaLabel: 'Expected arrival time', startDelivery: 'Start delivery',
    deliveryProgressLabel: 'Delivery progress',
    markHalfway: 'Mark halfway reached', markArrived: 'Mark arrived at buyer',
    chooseFutureEta: 'Choose an expected arrival time in the future.',
    deliveryAccepted: 'Accepted — waiting for the seller to start delivery.',
    deliveryOnWay: 'Seller is on the way.', deliveryHalfway: 'Seller marked the halfway point.',
    deliveryArrived: 'Seller marked the order arrived. Confirm when it is in your hands.',
    deliveryNotStarted: 'Delivery has not started yet.',
    platformRatingTitle: 'How would you rate Artrekha?',
    ratePlatform: 'Rate the app', platformRatingSaved: 'Thanks for rating Artrekha.',
    platformRatingSummary: 'App rating', platformRatingCount: 'ratings',
    platformRatingEmpty: 'No app ratings yet.', platformRatingUnavailable: 'App rating is temporarily unavailable.',
    routeStartPoint: 'Seller start', routeEndPoint: 'Buyer destination',
    placeOrder: 'Place cash-on-delivery order', paymentPending: 'Cash on delivery',
    paymentInfo: 'Pay the seller when your order arrives. No online payment is collected.',
    backCart: 'Back to cart', dashboard: 'My dashboard', myOrders: 'My orders', purchases: 'My purchases',
    sellerDashboard: 'Seller dashboard', welcome: 'Your Artrekha space',
    dashboardIntro: 'Your creations, order requests, and deliveries—together in one place.',
    adminDashboard: 'Admin dashboard', totalAccounts: 'Accounts', totalListings: 'Listings',
    pendingReview: 'Pending review', totalOrders: 'Orders', adminProducts: 'Listing review',
    adminOrders: 'Recent orders', adminAccounts: 'Accounts', approveListing: 'Approve listing',
    rejectListing: 'Reject listing', adminProductApproved: 'Listing approved and published.',
    adminProductRejected: 'Listing rejected.', noPendingListings: 'No listings are waiting for review.',
    noAdminOrders: 'No orders have been placed yet.', roleColumn: 'Account type',
    noAdminAccounts: 'No accounts found.',
    accountCreated: 'Account created', lastActive: 'Last active', accountPurchases: 'Purchases',
    accountSales: 'Sales', accountListings: 'Listings', makeSeller: 'Make seller', makeBuyer: 'Make buyer',
    banAccount: 'Ban account', unbanAccount: 'Unban account', accountBannedStatus: 'Banned',
    accountActiveStatus: 'Active', confirmBanAccount: 'Ban this account from using the marketplace?',
    accountSaving: 'Saving account changes…', accountUpdated: 'Account updated.',
    accountBannedMessage: 'This account is banned from using the marketplace.',
    ratePurchase: 'Rate the seller', saveRating: 'Save seller rating', ratingSaved: 'Your rating was saved.',
    stars: 'stars',
    rejectedStatus: 'Rejected', pendingStatus: 'Pending',
    myListings: 'My listings', incomingOrders: 'Incoming order requests', buyerOrders: 'My order requests', openSection: 'Open page',
    newRequests: 'New requests', acceptedOrders: 'Accepted orders', allOrders: 'All orders',
    noAcceptedOrders: 'No accepted orders yet.',
    noListings: 'You have not listed any products yet.', noSellerOrders: 'No new order requests yet.',
    newOrderNotification: 'New order request', orderedItems: 'requested these products:',
    viewOrderRequests: 'Review requests', notifications: 'Notifications',
    noNotifications: 'You are all caught up.', reviewRequest: 'Review request',
    deleteListing: 'Delete listing', deleteConfirm: 'Delete this listing? This cannot be undone.',
    listingDeleted: 'Listing deleted.', listingPublished: 'Published', listingPending: 'Pending upload',
    orderRequestSent: 'Cash-on-delivery order placed. The seller will review your request.',
    orderStatus: 'Status', orderTotal: 'Order total', buyerLabel: 'Buyer',
    acceptOrder: 'Accept order', rejectOrder: 'Decline', orderAccepted: "Order accepted. Any location shared by the buyer and delivery details are now available.",
    orderRejected: 'Order request declined.', deliveryDetails: 'Delivery details',
    cashOnDelivery: 'Cash on delivery', orderShipped: 'Out for delivery', orderDelivered: 'Delivered',
    sellerDelivery: 'Delivery handled by seller', markDelivered: 'Mark delivered',
    deliveryCompleted: 'Order marked as arrived. The buyer must confirm receipt to complete it.',
    waitingForSeller: 'Live tracking is unavailable; the seller will handle delivery.', trackingMap: 'Live seller location',
    openRoute: 'Open route in map', lastLocationUpdate: 'Location updated',
    noBuyerOrders: 'You have not placed any order requests yet.',
    requestPending: 'Waiting for seller response', requestConfirmed: 'Accepted by seller',
    requestDeclined: 'Declined by seller', dashboardLoading: 'Loading your dashboard…',
    accountRequired: 'Sign in to see your personal dashboard and purchases.',
    signInAction: 'Sign in', register: 'Create account', close: 'Close',
    sellTitle: 'Your work deserves to be seen.', sellText: 'Share your art, notes, and ideas with a community that appreciates the effort.',
    howItWorks: 'A little about selling', sellStep1: 'Tell us about your creation.', sellStep2: 'Add an image and publish your listing.', sellStep3: 'Get discovered by curious buyers.',
    startListing: 'Start a listing', sellerPending: 'Ready to sell',
    sellerInfo: 'Your listing appears in the marketplace after its required image and files upload.',
    listingName: 'Product name', listingCategory: 'Category', listingPrice: 'Price (₹)',
    listingDescription: 'Tell us about your product',
    about: 'About us', contact: 'Contact us', aboutText: 'Artrekha is a student marketplace for creative work, useful learning resources, and school projects.',
    contactText: 'Have a question about Artrekha? Get in touch.',
    developerLabel: 'Developer', developerName: 'Himanshu',
    schoolLabel: 'School', schoolName: 'PM SHIRI School Nohar',
    contactNumberLabel: 'Contact number',
    supportEmailLabel: 'Email', whatsappLabel: 'WhatsApp',
    whatsappAction: 'Chat on WhatsApp', help: 'Help', helpIntro: 'Send a message to our support email. Your email app will open with the message ready to review.',
    messageLabel: 'Your message', sendEmail: 'Open email to send',
    profile: 'Profile', profileDetails: 'Personal details', addListing: 'Add listing',
    darkMode: 'Dark mode', lightMode: 'Light mode', english: 'English', hindi: 'हिंदी',
    developerPageTitle: 'Developer', developerIntro: 'The people behind Artrekha.',
    notProvided: 'Not provided', homeTab: 'Home', myOrdersTab: 'My orders',
    sellerRole: 'Seller account', buyerRole: 'Buyer account', adminRole: 'Administrator', accountOverview: 'Account overview',
    moreOptions: 'More options', mobileNavigation: 'Main navigation',
    emailAppNotice: 'Review the message in your email app and press Send there.',
    helpSubject: 'Artrekha support request',
    marketplace: 'Marketplace', home: 'Home', rupee: '₹', results: 'products',
    toastAdded: 'Added to your cart', toastRemoved: 'Removed from your cart',
    statusSetup: 'Integration pending', legal: 'Student-made, thoughtfully found.',
    popularLabel: 'Loved by learners', emptyOrders: 'Your order history will live here.',
    digitalNote: 'Digital files are only made available after verified payment.',
    loginTitle: 'Welcome back.', registerTitle: 'Make a little space for yourself.',
    authSubtitle: 'Sign in to your Artrekha account to continue.',
    name: 'Your name', password: 'Password',
    confirmPassword: 'Confirm password', forgotPassword: 'Forgot password?',
    createAccount: 'Create account', noAccount: 'New to Artrekha?', haveAccount: 'Already have an account?',
    sendReset: 'Send reset link', resetTitle: 'Choose a new password',
    resetSent: 'If an account exists for that email, a password reset link is on its way.',
    verifyTitle: 'Check your inbox', verifyText: 'We sent you a verification link. Confirm your email before signing in.',
    verifyDone: 'Your email is verified. You can now sign in.',
    authSetup: 'Connect Supabase to enable accounts. Add your project URL and anon key in .env.local.',
    authTryAgain: 'Something went wrong. Please try again.',
    passwordMismatch: 'Passwords do not match.', passwordLength: 'Use at least 8 characters.',
    sessionExpired: 'Your session expired. Sign in again.',
    requiredFields: 'Please complete all required fields.',
    terms: 'I agree to the marketplace terms and student safety guidelines.',
    signOut: 'Sign out', signedInAs: 'Signed in as',
    submitListing: 'Publish listing', listingSubmitted: 'Your product is now live in the marketplace.',
    itemFormat: 'Product format', listingPreview: 'Preview listings · not available to purchase',
    previewImage: 'Product image (JPEG, PNG, or WebP · max 5 MB)',
    digitalFile: 'PDF file (max 20 MB)', invalidPreview: 'Choose a JPEG, PNG, or WebP image up to 5 MB.',
    invalidDigitalFile: 'Choose a PDF file up to 20 MB.',
    listingPageTitle: 'Create a listing', listingPageText: 'A few details help the right people find your work.',
    listingPendingNotice: 'Your listing goes live after the image and required files upload.',
    listingCompleteTitle: 'Your listing is live.',
    backendReady: 'Supabase keys provided', backendMissing: 'Supabase setup required',
    retry: 'Try again',
  },
  hi: {
    navHome: 'होम', navExplore: 'देखें', navSell: 'बेचना शुरू करें', signIn: 'लॉग इन',
    cart: 'कार्ट', tagline: 'Your Talent. Your Creation. Your Earning.',
    hindiTagline: 'हुनर को पहचान, पहचान को कमाई!', intro: 'छोटी-सी रचनात्मकता, बड़ा कमाल।',
    introText: 'छात्रों की बनाई, सीखी और पसंद की चीज़ों के लिए एक खास बाज़ार।',
    madeByStudents: 'छात्रों की बनाई', thoughtfullyFound: 'ध्यान से चुनी गई',
    cashOnDeliveryOrders: 'कैश ऑन डिलीवरी',
    buyProducts: 'मार्केटप्लेस देखें', buyDesc: 'अनोखी कला, उपयोगी नोट्स और शानदार स्कूल प्रोजेक्ट खोजें।',
    startSelling: 'अपनी रचना साझा करें', sellDesc: 'अपनी रचनात्मकता को एक जगह दें। कोई आपका इंतज़ार कर रहा है।',
    browse: 'उत्पाद देखें', listProducts: 'उत्पाद सूचीबद्ध करें', categoryEyebrow: 'शुरुआत यहीं से करें',
    categoryTitle: 'अपनी पसंद की चीज़ खोजें।', categoryText: 'छात्रों द्वारा बनाया, जिज्ञासु मन के लिए।',
    artworks: 'कलाकृतियाँ', artworksDesc: 'मूल पेंटिंग, चित्र और हस्तनिर्मित चीज़ें।',
    notes: 'नोट्स', notesDesc: 'आसान अध्ययन नोट्स और रिविज़न गाइड।',
    projects: 'प्रोजेक्ट', projectsDesc: 'स्कूल प्रोजेक्ट, विज्ञान मॉडल और रचनात्मक चार्ट।',
    featured: 'हमारी कुछ पसंदीदा चीज़ें', viewAll: 'सभी देखें', search: 'कला, नोट्स, प्रोजेक्ट खोजें…',
    sortPopular: 'सबसे लोकप्रिय', sortNewest: 'नवीनतम पहले', sortLow: 'कीमत: कम से ज़्यादा', sortHigh: 'कीमत: ज़्यादा से कम',
    allCategories: 'सभी श्रेणियाँ', verified: 'जाँचा गया', digital: 'डिजिटल', physical: 'भौतिक',
    addCart: 'कार्ट में डालें', buyNow: 'अभी खरीदें', details: 'विवरण देखें', noResults: 'अभी कुछ नहीं मिला।',
    noResultsText: 'दूसरी खोज आज़माएँ या अलग श्रेणी चुनें।',
    detailsTitle: 'और करीब से देखें', productDetails: 'उत्पाद विवरण', category: 'श्रेणी',
    productType: 'उत्पाद का प्रकार', availability: 'उपलब्धता', available: 'उपलब्ध',
    secureNote: 'विक्रेता के ऑर्डर स्वीकार करने तक आपकी डिलीवरी जानकारी निजी रहती है।',
    cartTitle: 'आपका कार्ट', cartEmpty: 'आपका कार्ट किसी प्यारी चीज़ का इंतज़ार कर रहा है।',
    cartEmptyText: 'छात्रों की बनाई चीज़ें देखें और शुरुआत के लिए कोई पसंदीदा चीज़ चुनें।',
    continueShopping: 'और देखें', subtotal: 'उप-योग', shipping: 'शिपिंग',
    shownAtCheckout: 'विक्रेता से तय होगा', total: 'कुल', checkout: 'चेकआउट जारी रखें',
    remove: 'हटाएँ', checkoutTitle: 'चेकआउट से पहले कुछ जानकारी', orderSummary: 'ऑर्डर सारांश',
    fullName: 'पूरा नाम', email: 'ईमेल पता', phone: 'मोबाइल नंबर',
    address: 'सड़क का पता', district: 'ज़िला', city: 'शहर या गाँव', postal: 'पिन कोड',
    useLocation: 'मेरी मौजूदा लोकेशन इस्तेमाल करें', locationOptional: 'वैकल्पिक। लोकेशन ऑर्डर के साथ सेव होगी; ऑर्डर स्वीकारने के बाद विक्रेता इसे देख सकेगा और यह OpenStreetMap को भेजी जा सकती है।',
    locationAdded: 'मौजूदा लोकेशन जोड़ दी गई', locationUnavailable: 'लोकेशन उपलब्ध नहीं है। आप पता खुद भर सकते हैं।',
    locationPermissionDenied: 'लोकेशन की अनुमति नहीं मिली। आप पता खुद भर सकते हैं।',
    locationAccuracy: 'GPS की सटीकता', orderId: 'ऑर्डर आईडी', contactDetails: 'डिलीवरी संपर्क',
    trackOrder: 'ऑर्डर ट्रैक करें', hideTracking: 'ट्रैकिंग छिपाएँ', cancelOrder: 'ऑर्डर रद्द करें',
    deleteOrder: 'ऑर्डर हटाएँ', deleteOrderConfirm: 'क्या इस ऑर्डर को हिस्ट्री से हमेशा के लिए हटाएँ?',
    orderDeleted: 'ऑर्डर आपकी हिस्ट्री से हटा दिया गया।',
    viewOrder: 'ऑर्डर देखें',
    cancelOrderConfirm: 'डिस्पैच होने से पहले यह ऑर्डर रद्द करें?', orderCancelled: 'आपका ऑर्डर रद्द कर दिया गया।',
    cancelledByBuyer: 'खरीदार ने रद्द किया', buyerCancelledNotice: 'खरीदार ने यह ऑर्डर रद्द कर दिया।',
    orderAcceptedNotice: 'विक्रेता ने आपका ऑर्डर स्वीकार किया।', orderDeclinedNotice: 'विक्रेता ने आपका ऑर्डर अस्वीकार किया।',
    orderAcceptedSuccessTitle: 'ऑर्डर सफलतापूर्वक स्वीकार हुआ',
    orderAcceptedSuccessText: 'विक्रेता ने आपका अनुरोध स्वीकार कर लिया है। डिलीवरी की जानकारी यहाँ मिलेगी।',
    orderShippedNotice: 'आपका ऑर्डर रास्ते में है।', orderDeliveredNotice: 'आपका ऑर्डर डिलीवर हो गया है। मिलने के बाद पुष्टि करें।',
    orderHalfwayNotice: 'विक्रेता ने बताया है कि आपका ऑर्डर आधा रास्ता पहुँच गया है।',
    orderComplete: 'ऑर्डर पूरा', completeOrder: 'ऑर्डर मिला—पूरा करें', orderCompleteSuccess: 'आपका ऑर्डर पूरा हो गया।',
    orderCompleteSuccessText: 'आपने ऑर्डर मिलने की पुष्टि कर दी है। Artrekha से खरीदारी के लिए धन्यवाद।',
    buyerCompletedSuccessTitle: 'खरीदार ने डिलीवरी की पुष्टि की',
    buyerCompletedSuccessText: 'खरीदार को ऑर्डर मिल गया है। यह ऑर्डर अब पूरा हो गया है।',
    buyerCompletedNotice: 'खरीदार ने ऑर्डर पूरा होने की पुष्टि की।', deliveryRoute: 'डिलीवरी का रास्ता',
    distanceRemaining: 'लगभग बाकी दूरी', routeProgress: 'रास्ते की प्रगति',
    estimatedArrival: 'अनुमानित यात्रा समय', deliveryBy: 'विक्रेता का अनुमान',
    deliveryIn: 'अनुमानित समय', arrivesToday: 'आज पहुँचने की उम्मीद', routeStarted: 'डिलीवरी शुरू हुई',
    day: 'दिन', days: 'दिन',
    routeMoving: 'रास्ते में है', routeHalfway: 'लगभग आधा रास्ता पूरा', routeAlmostThere: 'लगभग पहुँच गया',
    waitingForRoute: 'विक्रेता की पहली लोकेशन साझा होने पर ट्रैकिंग शुरू होगी।',
    routeUnavailable: 'सड़क का रास्ता अभी उपलब्ध नहीं है। लोकेशन अपडेट जारी रहेंगे।',
    routePrivacyNote: 'लाइव सड़क रास्ता खोलने पर शुरुआती और अंतिम लोकेशन सार्वजनिक रूटिंग सेवा को भेजी जाती है।',
    deliveryEstimatePending: 'विक्रेता डिलीवरी करेगा; जानकारी के लिए उससे संपर्क करें।',
    deliveryEtaLabel: 'पहुँचने का अनुमानित समय', startDelivery: 'डिलीवरी शुरू करें',
    deliveryProgressLabel: 'डिलीवरी की प्रगति',
    markHalfway: 'आधा रास्ता पूरा चिह्नित करें', markArrived: 'खरीदार के पास पहुँचा चिह्नित करें',
    chooseFutureEta: 'भविष्य का अनुमानित पहुँचने का समय चुनें।',
    deliveryAccepted: 'स्वीकार हुआ — विक्रेता के डिलीवरी शुरू करने का इंतज़ार है।',
    deliveryOnWay: 'विक्रेता रास्ते में है।', deliveryHalfway: 'विक्रेता ने आधा रास्ता पूरा चिह्नित किया।',
    deliveryArrived: 'विक्रेता ने ऑर्डर पहुँचा हुआ चिह्नित किया। सामान मिलने पर पुष्टि करें।',
    deliveryNotStarted: 'डिलीवरी अभी शुरू नहीं हुई है।',
    platformRatingTitle: 'आप Artrekha ऐप को कितनी रेटिंग देंगे?',
    ratePlatform: 'ऐप को रेट करें', platformRatingSaved: 'Artrekha को रेट करने के लिए धन्यवाद।',
    platformRatingSummary: 'ऐप रेटिंग', platformRatingCount: 'रेटिंग',
    platformRatingEmpty: 'अभी ऐप की कोई रेटिंग नहीं है।', platformRatingUnavailable: 'ऐप रेटिंग अभी उपलब्ध नहीं है।',
    routeStartPoint: 'विक्रेता की शुरुआत', routeEndPoint: 'खरीदार का पता',
    placeOrder: 'कैश ऑन डिलीवरी ऑर्डर करें', paymentPending: 'कैश ऑन डिलीवरी',
    paymentInfo: 'ऑर्डर पहुँचने पर विक्रेता को भुगतान करें। ऑनलाइन भुगतान नहीं लिया जाएगा।',
    backCart: 'कार्ट पर वापस जाएँ', dashboard: 'मेरा डैशबोर्ड', myOrders: 'मेरे ऑर्डर', purchases: 'मेरी खरीदारी',
    sellerDashboard: 'विक्रेता डैशबोर्ड', welcome: 'आपका Artrekha स्थान',
    dashboardIntro: 'आपकी रचनाएँ, ऑर्डर अनुरोध और डिलीवरी—सब एक ही जगह।',
    adminDashboard: 'एडमिन डैशबोर्ड', totalAccounts: 'अकाउंट', totalListings: 'लिस्टिंग',
    pendingReview: 'समीक्षा बाकी', totalOrders: 'ऑर्डर', adminProducts: 'लिस्टिंग की समीक्षा',
    adminOrders: 'हाल के ऑर्डर', adminAccounts: 'अकाउंट', approveListing: 'लिस्टिंग स्वीकारें',
    rejectListing: 'लिस्टिंग अस्वीकारें', adminProductApproved: 'लिस्टिंग स्वीकार कर प्रकाशित हुई।',
    adminProductRejected: 'लिस्टिंग अस्वीकार की गई।', noPendingListings: 'समीक्षा के लिए कोई लिस्टिंग बाकी नहीं।',
    noAdminOrders: 'अभी कोई ऑर्डर नहीं है।', roleColumn: 'अकाउंट प्रकार',
    noAdminAccounts: 'कोई अकाउंट नहीं मिला।',
    accountCreated: 'अकाउंट बनाया', lastActive: 'आखिरी सक्रियता', accountPurchases: 'खरीदारी',
    accountSales: 'बिक्री', accountListings: 'लिस्टिंग', makeSeller: 'विक्रेता बनाएँ', makeBuyer: 'खरीदार बनाएँ',
    banAccount: 'अकाउंट बैन करें', unbanAccount: 'अकाउंट अनबैन करें', accountBannedStatus: 'बैन',
    accountActiveStatus: 'सक्रिय', confirmBanAccount: 'इस अकाउंट को मार्केटप्लेस इस्तेमाल करने से रोकें?',
    accountSaving: 'अकाउंट अपडेट हो रहा है…', accountUpdated: 'अकाउंट अपडेट हो गया।',
    accountBannedMessage: 'यह अकाउंट मार्केटप्लेस इस्तेमाल नहीं कर सकता।',
    ratePurchase: 'विक्रेता को रेट करें', saveRating: 'विक्रेता की रेटिंग सेव करें', ratingSaved: 'आपकी रेटिंग सेव हो गई।',
    stars: 'स्टार',
    rejectedStatus: 'अस्वीकृत', pendingStatus: 'बाकी',
    myListings: 'मेरी लिस्टिंग', incomingOrders: 'नए ऑर्डर अनुरोध', buyerOrders: 'मेरे ऑर्डर अनुरोध', openSection: 'पेज खोलें',
    newRequests: 'नए अनुरोध', acceptedOrders: 'स्वीकृत ऑर्डर', allOrders: 'सभी ऑर्डर',
    noAcceptedOrders: 'अभी कोई स्वीकृत ऑर्डर नहीं है।',
    noListings: 'आपने अभी कोई उत्पाद सूचीबद्ध नहीं किया है।', noSellerOrders: 'अभी कोई नया ऑर्डर अनुरोध नहीं है।',
    newOrderNotification: 'नया ऑर्डर अनुरोध', orderedItems: 'ने ये उत्पाद माँगे हैं:',
    viewOrderRequests: 'अनुरोध देखें', notifications: 'सूचनाएँ',
    noNotifications: 'अभी कोई नई सूचना नहीं है।', reviewRequest: 'अनुरोध देखें',
    deleteListing: 'लिस्टिंग हटाएँ', deleteConfirm: 'यह लिस्टिंग हटाएँ? यह वापस नहीं होगी।',
    listingDeleted: 'लिस्टिंग हटा दी गई।', listingPublished: 'प्रकाशित', listingPending: 'अपलोड बाकी',
    orderRequestSent: 'कैश ऑन डिलीवरी ऑर्डर भेज दिया। विक्रेता आपके अनुरोध की पुष्टि करेगा।',
    orderStatus: 'स्थिति', orderTotal: 'ऑर्डर कुल', buyerLabel: 'खरीदार',
    acceptOrder: 'ऑर्डर स्वीकारें', rejectOrder: 'मना करें', orderAccepted: 'ऑर्डर स्वीकार हुआ। खरीदार ने लोकेशन साझा की है तो वह और डिलीवरी की जानकारी अब उपलब्ध है।',
    orderRejected: 'ऑर्डर अनुरोध अस्वीकार किया।', deliveryDetails: 'डिलीवरी की जानकारी',
    cashOnDelivery: 'कैश ऑन डिलीवरी', orderShipped: 'डिलीवरी के लिए निकल गया', orderDelivered: 'डिलीवर हो गया',
    sellerDelivery: 'डिलीवरी विक्रेता करेगा', markDelivered: 'डिलीवर हुआ चिह्नित करें',
    deliveryCompleted: 'ऑर्डर पहुँचा हुआ चिह्नित है। इसे पूरा करने के लिए खरीदार को मिलने की पुष्टि करनी होगी।',
    waitingForSeller: 'लाइव ट्रैकिंग उपलब्ध नहीं है; विक्रेता डिलीवरी करेगा।', trackingMap: 'विक्रेता की लाइव लोकेशन',
    openRoute: 'मैप में रास्ता खोलें', lastLocationUpdate: 'लोकेशन अपडेट',
    noBuyerOrders: 'आपने अभी कोई ऑर्डर अनुरोध नहीं भेजा है।',
    requestPending: 'विक्रेता के जवाब का इंतज़ार', requestConfirmed: 'विक्रेता ने स्वीकार किया',
    requestDeclined: 'विक्रेता ने मना किया', dashboardLoading: 'डैशबोर्ड लोड हो रहा है…',
    accountRequired: 'अपना डैशबोर्ड और खरीदारी देखने के लिए लॉग इन करें।',
    signInAction: 'लॉग इन', register: 'अकाउंट बनाएँ', close: 'बंद करें',
    sellTitle: 'आपकी रचना सबको दिखनी चाहिए।', sellText: 'अपनी कला, नोट्स और विचार ऐसे लोगों से साझा करें जो आपकी मेहनत की कद्र करें।',
    howItWorks: 'बेचने के बारे में', sellStep1: 'अपनी रचना के बारे में बताएँ।', sellStep2: 'तस्वीर जोड़ें और सूची प्रकाशित करें।', sellStep3: 'जिज्ञासु खरीदारों तक पहुँचें।',
    startListing: 'सूची बनाएँ', sellerPending: 'बेचना शुरू करें',
    sellerInfo: 'ज़रूरी तस्वीर और फ़ाइलें अपलोड होते ही आपकी लिस्टिंग मार्केटप्लेस पर दिखेगी।',
    listingName: 'उत्पाद का नाम', listingCategory: 'श्रेणी', listingPrice: 'कीमत (₹)',
    listingDescription: 'अपने उत्पाद के बारे में बताएँ',
    about: 'हमारे बारे में', contact: 'संपर्क करें', aboutText: 'Artrekha रचनात्मक काम, पढ़ाई की उपयोगी सामग्री और स्कूल प्रोजेक्ट के लिए छात्रों का मार्केटप्लेस है।',
    contactText: 'Artrekha के बारे में कोई सवाल है? संपर्क करें।',
    developerLabel: 'डेवलपर', developerName: 'हिमांशु',
    schoolLabel: 'विद्यालय', schoolName: 'पीएम शिरी स्कूल नोहर',
    contactNumberLabel: 'संपर्क नंबर',
    supportEmailLabel: 'ईमेल', whatsappLabel: 'व्हाट्सऐप',
    whatsappAction: 'व्हाट्सऐप पर चैट करें', help: 'मदद', helpIntro: 'सहायता ईमेल पर संदेश भेजें। आपका ईमेल ऐप संदेश तैयार करके खोलेगा।',
    messageLabel: 'आपका संदेश', sendEmail: 'ईमेल भेजने के लिए खोलें',
    profile: 'प्रोफ़ाइल', profileDetails: 'व्यक्तिगत जानकारी', addListing: 'लिस्टिंग जोड़ें',
    darkMode: 'डार्क मोड', lightMode: 'लाइट मोड', english: 'English', hindi: 'हिंदी',
    developerPageTitle: 'डेवलपर', developerIntro: 'Artrekha बनाने वाली टीम।',
    notProvided: 'जानकारी उपलब्ध नहीं', homeTab: 'होम', myOrdersTab: 'मेरे ऑर्डर',
    sellerRole: 'विक्रेता अकाउंट', buyerRole: 'खरीदार अकाउंट', adminRole: 'एडमिन', accountOverview: 'अकाउंट की जानकारी',
    moreOptions: 'और विकल्प', mobileNavigation: 'मुख्य नेविगेशन',
    emailAppNotice: 'ईमेल ऐप में संदेश जाँचें और वहाँ से भेजें।',
    helpSubject: 'Artrekha सहायता अनुरोध',
    marketplace: 'मार्केटप्लेस', home: 'होम', rupee: '₹', results: 'उत्पाद',
    toastAdded: 'कार्ट में जोड़ा गया', toastRemoved: 'कार्ट से हटाया गया',
    statusSetup: 'सेटअप बाकी है', legal: 'छात्रों की बनाई, सोच-समझकर चुनी।',
    popularLabel: 'विद्यार्थियों की पसंद', emptyOrders: 'आपके ऑर्डर यहाँ दिखाई देंगे।',
    digitalNote: 'डिजिटल फ़ाइलें सत्यापित भुगतान के बाद ही उपलब्ध होंगी।',
    loginTitle: 'वापस स्वागत है।', registerTitle: 'अपनी एक छोटी-सी जगह बनाएँ।',
    authSubtitle: 'आगे बढ़ने के लिए अपने Artrekha अकाउंट में लॉग इन करें।',
    name: 'आपका नाम', password: 'पासवर्ड',
    confirmPassword: 'पासवर्ड फिर से लिखें', forgotPassword: 'पासवर्ड भूल गए?',
    createAccount: 'अकाउंट बनाएँ', noAccount: 'Artrekha पर नए हैं?', haveAccount: 'पहले से अकाउंट है?',
    sendReset: 'रीसेट लिंक भेजें', resetTitle: 'नया पासवर्ड चुनें',
    resetSent: 'अगर इस ईमेल से अकाउंट है, तो पासवर्ड रीसेट लिंक भेज दिया गया है।',
    verifyTitle: 'अपना ईमेल देखें', verifyText: 'हमने ईमेल सत्यापन लिंक भेजा है। लॉग इन से पहले ईमेल की पुष्टि करें।',
    verifyDone: 'आपका ईमेल सत्यापित है। अब लॉग इन कर सकते हैं।',
    authSetup: 'अकाउंट चालू करने के लिए Supabase जोड़ें। .env.local में प्रोजेक्ट URL और anon key डालें।',
    authTryAgain: 'कुछ गड़बड़ हुई। कृपया फिर कोशिश करें।',
    passwordMismatch: 'दोनों पासवर्ड एक जैसे नहीं हैं।', passwordLength: 'कम से कम 8 अक्षर इस्तेमाल करें।',
    sessionExpired: 'आपका सेशन समाप्त हो गया। फिर से लॉग इन करें।',
    requiredFields: 'कृपया सभी ज़रूरी फ़ील्ड भरें।',
    terms: 'मैं मार्केटप्लेस की शर्तों और छात्र सुरक्षा निर्देशों से सहमत हूँ।',
    signOut: 'लॉग आउट', signedInAs: 'लॉग इन हैं',
    submitListing: 'लिस्टिंग प्रकाशित करें', listingSubmitted: 'आपका उत्पाद अब मार्केटप्लेस पर दिख रहा है।',
    itemFormat: 'उत्पाद का प्रकार', listingPreview: 'उदाहरण उत्पाद · खरीद के लिए उपलब्ध नहीं',
    previewImage: 'उत्पाद की तस्वीर (JPEG, PNG या WebP · अधिकतम 5 MB)',
    digitalFile: 'PDF फ़ाइल (अधिकतम 20 MB)', invalidPreview: '5 MB तक की JPEG, PNG या WebP तस्वीर चुनें।',
    invalidDigitalFile: '20 MB तक की PDF फ़ाइल चुनें।',
    listingPageTitle: 'उत्पाद की सूची बनाएँ', listingPageText: 'कुछ जानकारी से सही लोग आपकी रचना खोज पाएँगे।',
    listingPendingNotice: 'तस्वीर और ज़रूरी फ़ाइलें अपलोड होते ही आपकी लिस्टिंग लाइव होगी।',
    listingCompleteTitle: 'आपकी लिस्टिंग लाइव है।',
    backendReady: 'Supabase keys दी गई हैं', backendMissing: 'Supabase सेटअप ज़रूरी है',
    retry: 'फिर कोशिश करें',
  },
}

const categories = ['artworks', 'notes', 'projects']
const money = (amount) => `₹${amount.toLocaleString('en-IN')}`
const readStored = (key, fallback) => {
  try {
    const value = window.localStorage.getItem(key)
    return value ?? fallback
  } catch {
    return fallback
  }
}
const dashboardViews = ['overview', 'listings', 'incoming-orders', 'buyer-orders', 'admin']
const initialPage = readStored('minisells-page', 'home') === 'dashboard' ? 'dashboard' : 'home'
const storedDashboardView = readStored('minisells-dashboard-view', 'overview')
const initialDashboardView = dashboardViews.includes(storedDashboardView) ? storedDashboardView : 'overview'
const readOrderStatusSnapshot = (userId) => {
  try {
    const stored = window.localStorage.getItem(`minisells-order-status:${userId}`)
    if (!stored) return null
    const snapshot = JSON.parse(stored)
    return {
      seller: new Map(snapshot.seller),
      buyer: new Map(snapshot.buyer),
    }
  } catch {
    return null
  }
}
const readCart = (key) => {
  try {
    const items = JSON.parse(readStored(key, '[]'))
    return Array.isArray(items) ? items : []
  } catch {
    return []
  }
}

function Icon({ name, size = 20 }) {
  const paths = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    cart: <><path d="M3 4h2l2.4 11.4a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.6L22 8H6" /><circle cx="10" cy="21" r="1" /><circle cx="18" cy="21" r="1" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    back: <><path d="M19 12H5" /><path d="m11 18-6-6 6-6" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
    moon: <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    more: <><circle cx="12" cy="5" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="12" cy="19" r="1" /></>,
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v12h14V9M9 21v-7h6v7" /></>,
    orders: <><path d="M7 3h10l3 3v15H4V3h3Z" /><path d="M8 11h8M8 15h8M8 7h3" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    star: <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />,
    heart: <path d="M20.8 8.6c0 4.5-8.8 10-8.8 10s-8.8-5.5-8.8-10a4.6 4.6 0 0 1 8.8-1.8 4.6 4.6 0 0 1 8.8 1.8Z" />,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    bag: <><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
    sparkle: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 14 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z" /></>,
    message: <><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" /><path d="M8 12h8M8 8.5h5" /></>,
  }
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

function App() {
  const [language, setLanguage] = useState(() => readStored('minisells-language', 'en'))
  const [theme, setTheme] = useState(() => readStored('minisells-theme', 'light'))
  const [page, setPage] = useState(initialPage)
  const [authMode, setAuthMode] = useState('login')
  const [authForm, setAuthForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '', acceptedTerms: false })
  const [authUser, setAuthUser] = useState(null)
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState('')
  const [authNotice, setAuthNotice] = useState('')
  const [category, setCategory] = useState('all')
  const [productId, setProductId] = useState(null)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('popular')
  const cartKey = `minisells-cart:${authUser?.id || 'guest'}`
  const [cartState, setCartState] = useState(() => ({
    key: 'minisells-cart:guest',
    items: readCart('minisells-cart:guest'),
  }))
  const [toast, setToast] = useState('')
  const [moreMenu, setMoreMenu] = useState(false)
  const [notificationPanelOpen, setNotificationPanelOpen] = useState(false)
  const [redirectAfterAuth, setRedirectAfterAuth] = useState('')
  const [draft, setDraft] = useState({ name: '', category: 'artworks', itemType: 'physical', price: '', description: '' })
  const [previewFile, setPreviewFile] = useState(null)
  const [digitalFile, setDigitalFile] = useState(null)
  const [listingBusy, setListingBusy] = useState(false)
  const [listingError, setListingError] = useState('')
  const [listingSuccess, setListingSuccess] = useState(false)
  const [checkoutForm, setCheckoutForm] = useState({ name: '', phone: '', address: '', district: '', city: '', postalCode: '', latitude: null, longitude: null, locationAccuracy: null })
  const [checkoutBusy, setCheckoutBusy] = useState(false)
  const [checkoutLocationBusy, setCheckoutLocationBusy] = useState(false)
  const [checkoutError, setCheckoutError] = useState('')
  const [checkoutConfirmation, setCheckoutConfirmation] = useState(null)
  const [dashboardData, setDashboardData] = useState({
    profile: null, listings: [], sellerOrders: [], sellerItems: [], buyerOrders: [], buyerItems: [], tracking: [],
    adminProducts: [], adminOrders: [], adminOrderItems: [], adminProfiles: [], buyerReviews: [], platformReviews: [],
  })
  const [profileData, setProfileData] = useState(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [notificationOrders, setNotificationOrders] = useState({ sellerOrders: [], buyerOrders: [] })
  const [siteNotification, setSiteNotification] = useState(null)
  const [dashboardView, setDashboardView] = useState(initialDashboardView)
  const [sellerOrderFilter, setSellerOrderFilter] = useState('requests')
  const [dashboardLoading, setDashboardLoading] = useState(false)
  const [dashboardError, setDashboardError] = useState('')
  const [dashboardNotice, setDashboardNotice] = useState('')
  const [dashboardRefresh, setDashboardRefresh] = useState(0)
  const [dashboardAction, setDashboardAction] = useState('')
  const [ratingDrafts, setRatingDrafts] = useState({})
  const [platformRatingDrafts, setPlatformRatingDrafts] = useState({})
  const [deliveryEstimates, setDeliveryEstimates] = useState({})
  const [platformRating, setPlatformRating] = useState(null)
  const [platformRatingError, setPlatformRatingError] = useState('')
  const [trackingExpandedOrderIds, setTrackingExpandedOrderIds] = useState({})
  const [roadRoutes, setRoadRoutes] = useState({})
  const [helpMailLink, setHelpMailLink] = useState('')
  const [marketProducts, setMarketProducts] = useState(supabaseConfigured ? [] : products)
  const [catalogLoading, setCatalogLoading] = useState(false)
  const [catalogError, setCatalogError] = useState('')
  const orderStatusSnapshot = useRef(null)
  const routeRequestTimes = useRef(new Map())
  const t = copy[language]
  const selectedProduct = marketProducts.find((product) => product.id === productId)
  const isAccountBanned = Boolean(authUser && (profileData?.is_banned || dashboardData.profile?.is_banned))
  const expandedTrackingOrderIds = dashboardData.buyerOrders
    .filter((order) => trackingExpandedOrderIds[order.id] && ['confirmed', 'processing', 'shipped'].includes(order.order_status))
    .map((order) => order.id)
  const expandedTrackingKey = expandedTrackingOrderIds.join(',')
  const expandedRouteTargetsKey = JSON.stringify(dashboardData.buyerOrders
    .filter((order) => trackingExpandedOrderIds[order.id] && ['confirmed', 'processing', 'shipped'].includes(order.order_status))
    .map((order) => {
      const tracking = dashboardData.tracking.find((row) => row.order_id === order.id)
      return {
        orderId: order.id,
        startLatitude: tracking?.started_latitude ?? tracking?.latitude ?? null,
        startLongitude: tracking?.started_longitude ?? tracking?.longitude ?? null,
        endLatitude: order.shipping_latitude,
        endLongitude: order.shipping_longitude,
      }
    }))

  useEffect(() => {
    if (!supabaseConfigured || !['home', 'market', 'cart', 'checkout'].includes(page)) return undefined
    let active = true
    setCatalogLoading(true)
    fetchPublicProducts()
      .then((rows) => {
        if (!active) return
        const products = rows.map(mapPublicProduct)
        setMarketProducts(products)
        const availableProductIds = new Set(products.map((product) => product.id))
        setCartState((state) => state.key !== cartKey
          ? state
          : { ...state, items: state.items.filter((item) => availableProductIds.has(item.id)) })
        setCatalogError('')
      })
      .catch((error) => { if (active) setCatalogError(error.message || t.authTryAgain) })
      .finally(() => { if (active) setCatalogLoading(false) })
    return () => { active = false }
  }, [page, cartKey])

  useEffect(() => {
    const handleSessionExpired = () => {
      setAuthUser(null)
      setProfileData(null)
      setProfileLoading(false)
      setDashboardData({
        profile: null, listings: [], sellerOrders: [], sellerItems: [], buyerOrders: [], buyerItems: [], tracking: [],
        adminProducts: [], adminOrders: [], adminOrderItems: [], adminProfiles: [], buyerReviews: [], platformReviews: [],
      })
      setDashboardLoading(false)
      setDashboardAction('')
      setDashboardError('')
      setDashboardNotice('')
      setNotificationOrders({ sellerOrders: [], buyerOrders: [] })
      setSiteNotification(null)
      setNotificationPanelOpen(false)
      setTrackingExpandedOrderIds({})
      setAuthForm((current) => ({ ...current, password: '', confirmPassword: '' }))
      setAuthMode('login')
      setAuthNotice('')
      setAuthError(t.sessionExpired)
      setPage('auth')
    }

    window.addEventListener('minisells:session-expired', handleSessionExpired)
    return () => window.removeEventListener('minisells:session-expired', handleSessionExpired)
  }, [t.sessionExpired])

  useEffect(() => {
    let active = true
    const hashSession = acceptSessionFromUrl()
    const query = new URLSearchParams(window.location.search)
    const tokenHash = query.get('token_hash')
    const verificationType = query.get('type') || 'signup'

    if (hashSession) {
      setPage('auth')
      setAuthMode(hashSession.recovery ? 'reset' : 'login')
    }

    if (tokenHash) {
      setPage('auth')
      setAuthMode('verify')
      setAuthBusy(true)
      verifyEmailToken(tokenHash, verificationType)
        .then(async () => {
          if (!active) return
          if (verificationType === 'recovery') {
            setAuthMode('reset')
          } else {
            setAuthMode('login')
            setAuthNotice(t.verifyDone)
          }
          const restored = await restoreSession()
          if (active && restored) await activateAuthenticatedUser(restored.user)
          window.history.replaceState({}, document.title, window.location.pathname)
        })
        .catch((error) => { if (active) setAuthError(error.message || t.authTryAgain) })
        .finally(() => { if (active) setAuthBusy(false) })
    } else {
      restoreSession()
        .then(async (restored) => { if (active && restored) await activateAuthenticatedUser(restored.user) })
        .catch((error) => { if (active) setAuthError(error.message || t.authTryAgain) })
    }

    const authError = query.get('error_description')
    if (authError) {
      setPage('auth')
      setAuthError(authError.replace(/\+/g, ' '))
    }

    return () => { active = false }
  }, [])

  useEffect(() => {
    if (page !== 'dashboard' || !authUser || !supabaseConfigured) return undefined
    let active = true
    if (dashboardRefresh === 0) setDashboardLoading(true)
    setDashboardError('')

    async function loadDashboard() {
      const token = await getAccessToken()
      if (!token) throw new Error(t.authTryAgain)
      const profile = await fetchCurrentProfile(authUser.id, token)
      if (profile?.role === 'admin') {
        const [adminProducts, adminOrders, adminOrderItems, adminProfiles, buyerOrders] = await Promise.all([
          fetchAdminProducts(token),
          fetchAdminOrders(token),
          fetchAdminOrderItems(token),
          fetchAdminProfiles(token),
          fetchBuyerOrders(authUser.id, token),
        ])
        const buyerOrderIds = buyerOrders.map((order) => order.id)
        const [buyerItems, buyerReviews, platformReviews] = await Promise.all([
          fetchBuyerOrderItems(token, buyerOrderIds),
          fetchBuyerOrderReviews(token, buyerOrderIds),
          fetchBuyerPlatformReviews(token, buyerOrderIds),
        ])
        if (active) {
          setDashboardData({
            profile, listings: [], sellerOrders: [], sellerItems: [], buyerOrders, buyerItems, tracking: [],
            adminProducts, adminOrders, adminOrderItems, adminProfiles, buyerReviews, platformReviews,
          })
          setDashboardView('admin')
        }
        return
      }
      const [listings, sellerOrders, sellerItems, buyerOrders] = await Promise.all([
        fetchSellerProducts(authUser.id, token),
        fetchSellerOrders(token),
        fetchSellerOrderItems(token),
        fetchBuyerOrders(authUser.id, token),
      ])
      const buyerOrderIds = buyerOrders.map((order) => order.id)
      const [buyerItems, buyerReviews, platformReviews] = await Promise.all([
        fetchBuyerOrderItems(token, buyerOrderIds),
        fetchBuyerOrderReviews(token, buyerOrderIds),
        fetchBuyerPlatformReviews(token, buyerOrderIds),
      ])
      if (active) {
        if (dashboardView === 'admin') setDashboardView('overview')
        setDashboardData({
          profile, listings, sellerOrders, sellerItems, buyerOrders, buyerItems, tracking: [],
          adminProducts: [], adminOrders: [], adminOrderItems: [], adminProfiles: [], buyerReviews, platformReviews,
        })
      }
    }

    loadDashboard()
      .catch((error) => { if (active) setDashboardError(error.message || t.authTryAgain) })
      .finally(() => { if (active) setDashboardLoading(false) })

    return () => { active = false }
  }, [page, authUser, dashboardRefresh])

  useEffect(() => {
    if (page !== 'dashboard' || !authUser || !supabaseConfigured) return undefined
    const interval = window.setInterval(() => setDashboardRefresh((current) => current + 1), 30_000)
    return () => window.clearInterval(interval)
  }, [page, authUser])

  useEffect(() => {
    if (!authUser || !supabaseConfigured) {
      orderStatusSnapshot.current = null
      setNotificationOrders({ sellerOrders: [], buyerOrders: [] })
      setSiteNotification(null)
      setNotificationPanelOpen(false)
      return undefined
    }

    let active = true
    let requestInFlight = false
    let itemSnapshotKey = null
    orderStatusSnapshot.current = readOrderStatusSnapshot(authUser.id)

    const refreshOrderNotifications = async () => {
      if (requestInFlight) return
      requestInFlight = true
      try {
        const token = await getAccessToken()
        if (!token) throw new Error(t.authTryAgain)
        const [sellerOrders, buyerOrders] = await Promise.all([
          fetchSellerOrders(token),
          fetchBuyerOrders(authUser.id, token),
        ])
        if (!active) return

        const previous = orderStatusSnapshot.current
        let nextNotification = null
        if (!previous) {
          const cancelledOrder = sellerOrders.find((order) => order.order_status === 'cancelled_by_buyer')
          const pendingOrder = sellerOrders.find((order) => order.order_status === 'pending')
          if (pendingOrder) nextNotification = { type: 'new_seller_order', orderId: pendingOrder.id }
          else if (cancelledOrder) nextNotification = { type: 'buyer_cancelled', orderId: cancelledOrder.id }
        } else {
          for (const order of sellerOrders) {
            const previousStatus = previous.seller.get(order.id)
            if (order.order_status === 'pending' && previousStatus !== 'pending') {
              nextNotification = { type: 'new_seller_order', orderId: order.id }
              break
            }
            if (order.order_status === 'cancelled_by_buyer' && previousStatus !== 'cancelled_by_buyer') {
              nextNotification = { type: 'buyer_cancelled', orderId: order.id }
              break
            }
            if (order.order_status === 'completed' && previousStatus !== 'completed') {
              nextNotification = { type: 'buyer_completed', orderId: order.id }
              break
            }
          }
          if (!nextNotification) {
            for (const order of buyerOrders) {
              const previousOrder = previous.buyer.get(order.id)
              if (!previousOrder) continue
              if (previousOrder.delivery_stage !== order.delivery_stage) {
                if (order.delivery_stage === 'halfway') nextNotification = { type: 'order_halfway', orderId: order.id }
                else if (order.delivery_stage === 'arrived') nextNotification = { type: 'order_delivered', orderId: order.id }
                else if (order.delivery_stage === 'on_the_way') nextNotification = { type: 'order_shipped', orderId: order.id }
              }
              if (!nextNotification && previousOrder.order_status !== order.order_status) {
                if (order.order_status === 'confirmed') nextNotification = { type: 'order_accepted', orderId: order.id }
                else if (order.order_status === 'cancelled') nextNotification = { type: 'order_declined', orderId: order.id }
                else if (order.order_status === 'cancelled_by_buyer') nextNotification = { type: 'buyer_cancelled_by_me', orderId: order.id }
                else if (order.order_status === 'shipped') nextNotification = { type: 'order_shipped', orderId: order.id }
                else if (order.order_status === 'delivered') nextNotification = { type: 'order_delivered', orderId: order.id }
              }
              if (nextNotification) break
            }
          }
        }

        const nextSnapshot = {
          seller: new Map(sellerOrders.map((order) => [order.id, order.order_status])),
          buyer: new Map(buyerOrders.map((order) => [order.id, {
            order_status: order.order_status,
            delivery_stage: order.delivery_stage,
          }])),
        }
        orderStatusSnapshot.current = nextSnapshot
        try {
          window.localStorage.setItem(`minisells-order-status:${authUser.id}`, JSON.stringify({
            seller: [...nextSnapshot.seller],
            buyer: [...nextSnapshot.buyer],
          }))
        } catch { /* Notification restoration is optional. */ }
        setNotificationOrders({ sellerOrders, buyerOrders })
        setDashboardData((current) => ({ ...current, sellerOrders, buyerOrders }))
        const nextItemSnapshotKey = JSON.stringify([
          sellerOrders.map((order) => order.id),
          buyerOrders.map((order) => order.id),
        ])
        if (nextItemSnapshotKey !== itemSnapshotKey) {
          const buyerOrderIds = buyerOrders.map((order) => order.id)
          const [sellerItems, buyerItems] = await Promise.all([
            fetchSellerOrderItems(token),
            fetchBuyerOrderItems(token, buyerOrderIds),
          ])
          if (!active) return
          itemSnapshotKey = nextItemSnapshotKey
          setDashboardData((current) => ({ ...current, sellerItems, buyerItems }))
        }
        if (nextNotification) setSiteNotification(nextNotification)
        else {
          setSiteNotification((current) => {
            if (current?.type !== 'new_seller_order') return current
            return sellerOrders.some((order) => order.id === current.orderId && order.order_status === 'pending')
              ? current
              : null
          })
        }
      } catch (error) {
        if (active) setDashboardError(error.message || t.authTryAgain)
      } finally {
        requestInFlight = false
      }
    }

    refreshOrderNotifications()
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') refreshOrderNotifications()
    }
    window.addEventListener('focus', refreshWhenVisible)
    window.addEventListener('online', refreshWhenVisible)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    const interval = window.setInterval(refreshWhenVisible, 5_000)
    return () => {
      active = false
      window.clearInterval(interval)
      window.removeEventListener('focus', refreshWhenVisible)
      window.removeEventListener('online', refreshWhenVisible)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [authUser])

  useEffect(() => {
    if (page !== 'dashboard' || !authUser || !supabaseConfigured || !expandedTrackingKey) return undefined
    let active = true
    let requestInFlight = false
    const orderIds = expandedTrackingKey.split(',')
    const refreshTracking = async () => {
      if (requestInFlight) return
      requestInFlight = true
      try {
        const token = await getAccessToken()
        if (!token) throw new Error(t.authTryAgain)
        const tracking = await fetchOrderTracking(token, orderIds)
        if (active) setDashboardData((current) => ({ ...current, tracking }))
      } catch (error) {
        if (active) setDashboardError(error.message || t.authTryAgain)
      } finally {
        requestInFlight = false
      }
    }
    refreshTracking()
    const interval = window.setInterval(refreshTracking, 5_000)
    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [page, authUser, expandedTrackingKey])

  useEffect(() => {
    if (page !== 'dashboard' || !authUser || !supabaseConfigured || !expandedTrackingKey) return undefined
    let active = true
    const routeTargets = JSON.parse(expandedRouteTargetsKey)

    async function refreshRoadRoutes() {
      for (const target of routeTargets) {
        const { orderId, startLatitude, startLongitude, endLatitude, endLongitude } = target
        if (!hasCoordinates(startLatitude, startLongitude) || !hasCoordinates(endLatitude, endLongitude)) continue

        const requestKey = `${orderId}:${startLatitude}:${startLongitude}:${endLatitude}:${endLongitude}`
        const previousRequest = routeRequestTimes.current.get(requestKey) || 0
        if (Date.now() - previousRequest < 60_000) continue
        routeRequestTimes.current.set(requestKey, Date.now())
        setRoadRoutes((current) => ({ ...current, [orderId]: { loading: true, error: '' } }))
        try {
          const route = await fetchDrivingRoute(startLatitude, startLongitude, endLatitude, endLongitude)
          if (active) setRoadRoutes((current) => ({ ...current, [orderId]: { loading: false, error: '', route } }))
          else routeRequestTimes.current.delete(requestKey)
        } catch (error) {
          if (active) setRoadRoutes((current) => ({ ...current, [orderId]: { loading: false, error: error.message || t.routeUnavailable } }))
          else routeRequestTimes.current.delete(requestKey)
        }
      }
    }

    refreshRoadRoutes()
    return () => { active = false }
  }, [page, authUser, expandedTrackingKey, expandedRouteTargetsKey])

  useEffect(() => {
    if (!authUser) return
    setCheckoutForm((current) => ({
      ...current,
      name: current.name || authUser.user_metadata?.full_name || '',
      phone: current.phone || authUser.user_metadata?.mobile_number || '',
    }))
  }, [authUser])

  useEffect(() => {
    if (!authUser || !supabaseConfigured) return undefined
    let active = true
    setProfileData(null)
    setProfileLoading(true)
    setProfileError('')
    getAccessToken()
      .then((token) => {
        if (!token) throw new Error(t.authTryAgain)
        return fetchCurrentProfile(authUser.id, token)
      })
      .then((profile) => { if (active) setProfileData(profile) })
      .catch((error) => { if (active) setProfileError(error.message || t.authTryAgain) })
      .finally(() => { if (active) setProfileLoading(false) })
    return () => { active = false }
  }, [authUser])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { window.localStorage.setItem('minisells-theme', theme) } catch { /* Storage is optional. */ }
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = language
    try { window.localStorage.setItem('minisells-language', language) } catch { /* Storage is optional. */ }
  }, [language])

  useEffect(() => {
    try { window.localStorage.removeItem('minisells-cart') } catch { /* Storage is optional. */ }
  }, [])

  useEffect(() => {
    setCartState({ key: cartKey, items: readCart(cartKey) })
  }, [cartKey])

  useEffect(() => {
    if (cartState.key !== cartKey) return
    try { window.localStorage.setItem(cartKey, JSON.stringify(cartState.items)) } catch { /* Storage is optional. */ }
  }, [cartKey, cartState])

  useEffect(() => {
    try {
      window.localStorage.setItem('minisells-page', page === 'dashboard' ? 'dashboard' : 'home')
      if (page === 'dashboard') window.localStorage.setItem('minisells-dashboard-view', dashboardView)
    } catch { /* View restoration is optional. */ }
  }, [page, dashboardView])

  useEffect(() => {
    if (!supabaseConfigured) return undefined
    let active = true
    fetchPlatformRatingSummary()
      .then((summary) => {
        if (!active) return
        setPlatformRating(summary)
        setPlatformRatingError('')
      })
      .catch((error) => { if (active) setPlatformRatingError(error.message || t.authTryAgain) })
    return () => { active = false }
  }, [t.authTryAgain])

  useEffect(() => {
    if (!toast) return undefined
    const timeout = window.setTimeout(() => setToast(''), 2600)
    return () => window.clearTimeout(timeout)
  }, [toast])

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase()
    const filtered = marketProducts.filter((product) => {
      const matchesCategory = category === 'all' || product.category === category
      const searchable = `${product.name} ${product.nameHi} ${product.description} ${product.descriptionHi} ${product.type}`.toLowerCase()
      return matchesCategory && (!query || searchable.includes(query))
    })
    if (sort === 'newest') return filtered.slice().sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    if (sort === 'low') return filtered.slice().sort((a, b) => a.price - b.price)
    if (sort === 'high') return filtered.slice().sort((a, b) => b.price - a.price)
    return filtered.slice().sort((a, b) => b.popular - a.popular)
  }, [category, marketProducts, search, sort])

  const cart = cartState.key === cartKey ? cartState.items : []
  const cartItems = cart.map(({ id, quantity }) => ({
    product: marketProducts.find((product) => product.id === id),
    quantity,
  })).filter((item) => item.product)
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0)

  function navigate(nextPage) {
    setPage(nextPage)
    setTrackingExpandedOrderIds({})
    if (nextPage === 'dashboard') setDashboardView('overview')
    if (nextPage !== 'checkout') setCheckoutConfirmation(null)
    setMoreMenu(false)
    setAuthError('')
    setAuthNotice('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function navigateDashboardView(nextView) {
    setDashboardView(nextView)
    setTrackingExpandedOrderIds({})
    setDashboardError('')
    setDashboardNotice('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function openAuth(mode = 'login') {
    setAuthMode(mode)
    setAuthError('')
    setAuthNotice('')
    navigate('auth')
  }

  async function activateAuthenticatedUser(user) {
    const token = await getAccessToken()
    if (!token) throw new Error(t.authTryAgain)
    const profile = await fetchCurrentProfile(user.id, token)
    if (profile?.is_banned) {
      await signOut()
      setAuthUser(null)
      setProfileData(null)
      setAuthMode('login')
      setAuthError(t.accountBannedMessage)
      setPage('auth')
      return false
    }
    setProfileData(profile)
    setAuthUser(user)
    return true
  }

  async function submitAuth(event) {
    event.preventDefault()
    setAuthError('')
    setAuthNotice('')
    if (!supabaseConfigured) return

    if (authMode === 'register') {
      if (!authForm.name.trim() || !authForm.email.trim() || !authForm.phone.trim() || !authForm.password || !authForm.confirmPassword) {
        setAuthError(t.requiredFields)
        return
      }
      if (authForm.password.length < 8) {
        setAuthError(t.passwordLength)
        return
      }
      if (authForm.password !== authForm.confirmPassword) {
        setAuthError(t.passwordMismatch)
        return
      }
      if (!authForm.acceptedTerms) {
        setAuthError(t.requiredFields)
        return
      }
    }

    if (authMode === 'reset' && authForm.password.length < 8) {
      setAuthError(t.passwordLength)
      return
    }
    if (authMode === 'reset' && authForm.password !== authForm.confirmPassword) {
      setAuthError(t.passwordMismatch)
      return
    }

    setAuthBusy(true)
    try {
      if (authMode === 'register') {
        const result = await registerWithEmail(authForm)
        if (result.access_token && result.user) {
          const activated = await activateAuthenticatedUser(result.user)
          if (!activated) return
          const nextPage = redirectAfterAuth || 'dashboard'
          setRedirectAfterAuth('')
          navigate(nextPage)
        } else {
          setAuthMode('verify')
          setAuthNotice(t.verifyText)
        }
      } else if (authMode === 'login') {
        const result = await signInWithEmail(authForm)
        const activated = await activateAuthenticatedUser(result.user)
        if (!activated) return
        const nextPage = redirectAfterAuth || 'dashboard'
        setRedirectAfterAuth('')
        navigate(nextPage)
      } else if (authMode === 'forgot') {
        await requestPasswordReset(authForm.email)
        setAuthNotice(t.resetSent)
      } else if (authMode === 'reset') {
        const accessToken = await getAccessToken()
        if (!accessToken) throw new Error(t.authTryAgain)
        await updatePassword(authForm.password, accessToken)
        setAuthNotice(t.verifyDone)
        setAuthMode('login')
        setAuthForm((current) => ({ ...current, password: '', confirmPassword: '' }))
      }
    } catch (error) {
      setAuthError(error.message || t.authTryAgain)
    } finally {
      setAuthBusy(false)
    }
  }

  async function handleSignOut() {
    try {
      await signOut()
      setAuthUser(null)
      setDashboardData({
        profile: null, listings: [], sellerOrders: [], sellerItems: [], buyerOrders: [], buyerItems: [], tracking: [],
        adminProducts: [], adminOrders: [], adminOrderItems: [], adminProfiles: [], buyerReviews: [], platformReviews: [],
      })
      setDashboardRefresh(0)
      setDashboardNotice('')
      setDashboardError('')
      setNotificationOrders({ sellerOrders: [], buyerOrders: [] })
      setSiteNotification(null)
      setNotificationPanelOpen(false)
      setProfileData(null)
      setProfileError('')
      setTrackingExpandedOrderIds({})
      setListingSuccess(false)
      setCheckoutForm({ name: '', phone: '', address: '', district: '', city: '', postalCode: '', latitude: null, longitude: null, locationAccuracy: null })
      setAuthForm({ name: '', email: '', phone: '', password: '', confirmPassword: '', acceptedTerms: false })
      navigate('home')
    } catch (error) {
      setAuthError(error.message || t.authTryAgain)
    }
  }

  function prepareHelpEmail(event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const body = [
      `Name: ${formData.get('name')}`,
      `Reply email: ${formData.get('email')}`,
      '',
      String(formData.get('message') || ''),
    ].join('\n')
    const query = new URLSearchParams({ subject: t.helpSubject, body })
    setHelpMailLink(`mailto:innoavtechuru.himanshujangra@gmail.com?${query}`)
  }

  function openProduct(product) {
    setProductId(product.id)
    navigate('product')
  }

  function addToCart(product) {
    setCartState((state) => {
      if (state.key !== cartKey) return state
      const current = state.items
      const existing = current.find((item) => item.id === product.id)
      const items = existing
        ? current.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)
        : [...current, { id: product.id, quantity: 1 }]
      return { key: cartKey, items }
    })
    setToast(t.toastAdded)
  }

  function updateQuantity(id, amount) {
    setCartState((state) => {
      if (state.key !== cartKey) return state
      return {
        key: cartKey,
        items: state.items
          .map((item) => item.id === id ? { ...item, quantity: item.quantity + amount } : item)
          .filter((item) => item.quantity > 0),
      }
    })
  }

  async function submitOrderRequest(event) {
    event.preventDefault()
    if (!authUser) {
      setRedirectAfterAuth('checkout')
      openAuth('login')
      return
    }
    if (cartItems.length === 0) {
      setCheckoutError(t.cartEmpty)
      return
    }

    setCheckoutBusy(true)
    setCheckoutError('')
    try {
      const token = await getAccessToken()
      if (!token) throw new Error(t.authTryAgain)
      const orderedProducts = cartItems.map(({ product, quantity }) => ({ product, quantity }))
      const orderIds = await createOrderRequests({
        items: orderedProducts.map(({ product, quantity }) => ({ product_id: product.id, quantity })),
        shipping: checkoutForm,
      }, token)
      setCheckoutConfirmation({ items: orderedProducts, orderIds })
      setCartState({ key: cartKey, items: [] })
      setDashboardNotice(t.orderRequestSent)
      setDashboardRefresh((current) => current + 1)
      navigate('checkout')
    } catch (error) {
      setCheckoutError(error.message || t.authTryAgain)
    } finally {
      setCheckoutBusy(false)
    }
  }

  function requestCheckoutLocation() {
    if (!navigator.geolocation) {
      setCheckoutError(t.locationUnavailable)
      return
    }

    setCheckoutLocationBusy(true)
    setCheckoutError('')
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setCheckoutForm((current) => ({
        ...current,
        latitude: coords.latitude,
        longitude: coords.longitude,
        locationAccuracy: coords.accuracy,
      }))
      setCheckoutLocationBusy(false)
    }, (error) => {
      setCheckoutError(error.code === 1 ? t.locationPermissionDenied : t.locationUnavailable)
      setCheckoutLocationBusy(false)
    }, { enableHighAccuracy: true, maximumAge: 60_000, timeout: 20_000 })
  }

  async function removeSellerListing(productId) {
    if (!window.confirm(t.deleteConfirm)) return
    setDashboardAction(productId)
    setDashboardError('')
    setDashboardNotice('')
    try {
      const token = await getAccessToken()
      if (!token) throw new Error(t.authTryAgain)
      await deleteSellerProduct(productId, token)
      setCartState((state) => state.key !== cartKey
        ? state
        : { ...state, items: state.items.filter((item) => item.id !== productId) })
      setMarketProducts((current) => current.filter((product) => product.id !== productId))
      setDashboardNotice(t.listingDeleted)
      setDashboardRefresh((current) => current + 1)
    } catch (error) {
      setDashboardError(error.message || t.authTryAgain)
    } finally {
      setDashboardAction('')
    }
  }

  async function setAdminListingStatus(productId, status) {
    setDashboardAction(productId)
    setDashboardError('')
    setDashboardNotice('')
    try {
      const token = await getAccessToken()
      if (!token) throw new Error(t.authTryAgain)
      await updateAdminProductStatus(productId, status, token)
      setDashboardData((current) => ({
        ...current,
        adminProducts: current.adminProducts.map((product) => product.id === productId ? { ...product, status } : product),
      }))
      setDashboardNotice(status === 'approved' ? t.adminProductApproved : t.adminProductRejected)
    } catch (error) {
      setDashboardError(error.message || t.authTryAgain)
    } finally {
      setDashboardAction('')
    }
  }

  async function updateManagedAccount(profile, role, isBanned) {
    if (isBanned && !profile.is_banned && !window.confirm(t.confirmBanAccount)) return
    const previousRole = profile.role
    const previousBanStatus = profile.is_banned
    setDashboardAction(profile.id)
    setDashboardError('')
    setDashboardNotice(t.accountSaving)
    setDashboardData((current) => ({
      ...current,
      adminProfiles: current.adminProfiles.map((account) => account.id === profile.id
        ? { ...account, role, is_banned: isBanned }
        : account),
    }))
    try {
      const token = await getAccessToken()
      if (!token) throw new Error(t.authTryAgain)
      await updateAdminAccount(profile.id, role, isBanned, token)
      setDashboardNotice(t.accountUpdated)
      setDashboardRefresh((current) => current + 1)
    } catch (error) {
      setDashboardData((current) => ({
        ...current,
        adminProfiles: current.adminProfiles.map((account) => account.id === profile.id
          ? { ...account, role: previousRole, is_banned: previousBanStatus }
          : account),
      }))
      setDashboardNotice('')
      setDashboardError(error.message || t.authTryAgain)
    } finally {
      setDashboardAction('')
    }
  }

  async function submitOrderRating(orderId, rating) {
    setDashboardAction(orderId)
    setDashboardError('')
    setDashboardNotice('')
    try {
      const token = await getAccessToken()
      if (!token) throw new Error(t.authTryAgain)
      await submitBuyerOrderReview(orderId, rating, token)
      setRatingDrafts((current) => ({ ...current, [orderId]: rating }))
      setDashboardNotice(t.ratingSaved)
      setDashboardRefresh((current) => current + 1)
    } catch (error) {
      setDashboardError(error.message || t.authTryAgain)
    } finally {
      setDashboardAction('')
    }
  }

  async function submitPlatformOrderRating(orderId, rating) {
    setDashboardAction(orderId)
    setDashboardError('')
    setDashboardNotice('')
    try {
      const token = await getAccessToken()
      if (!token) throw new Error(t.authTryAgain)
      await submitPlatformReview(orderId, rating, token)
      setPlatformRatingDrafts((current) => ({ ...current, [orderId]: rating }))
      setDashboardNotice(t.platformRatingSaved)
      setDashboardRefresh((current) => current + 1)
      fetchPlatformRatingSummary()
        .then((summary) => {
          setPlatformRating(summary)
          setPlatformRatingError('')
        })
        .catch((error) => setPlatformRatingError(error.message || t.authTryAgain))
    } catch (error) {
      setDashboardError(error.message || t.authTryAgain)
    } finally {
      setDashboardAction('')
    }
  }

  async function cancelBuyerOrder(orderId) {
    if (!window.confirm(t.cancelOrderConfirm)) return
    setDashboardAction(orderId)
    setDashboardError('')
    setDashboardNotice('')
    try {
      const token = await getAccessToken()
      if (!token) throw new Error(t.authTryAgain)
      await cancelBuyerOrderRequest(orderId, token)
      setDashboardNotice(t.orderCancelled)
      setSiteNotification({ type: 'buyer_cancelled_by_me', orderId })
      setDashboardRefresh((current) => current + 1)
    } catch (error) {
      setDashboardError(error.message || t.authTryAgain)
    } finally {
      setDashboardAction('')
    }
  }

  async function deleteBuyerOrder(orderId) {
    if (!window.confirm(t.deleteOrderConfirm)) return
    setDashboardAction(orderId)
    setDashboardError('')
    setDashboardNotice('')
    try {
      const token = await getAccessToken()
      if (!token) throw new Error(t.authTryAgain)
      await deleteBuyerOrderRequest(orderId, token)
      setDashboardNotice(t.orderDeleted)
      setDashboardRefresh((current) => current + 1)
    } catch (error) {
      setDashboardError(error.message || t.authTryAgain)
    } finally {
      setDashboardAction('')
    }
  }

  async function completeBuyerOrder(orderId) {
    setDashboardAction(orderId)
    setDashboardError('')
    setDashboardNotice('')
    try {
      const token = await getAccessToken()
      if (!token) throw new Error(t.authTryAgain)
      await completeBuyerOrderRequest(orderId, token)
      setDashboardNotice(t.orderCompleteSuccess)
      setDashboardRefresh((current) => current + 1)
    } catch (error) {
      setDashboardError(error.message || t.authTryAgain)
    } finally {
      setDashboardAction('')
    }
  }

  async function respondToOrder(orderId, accept) {
    setDashboardAction(orderId)
    setDashboardError('')
    setDashboardNotice('')
    try {
      const token = await getAccessToken()
      if (!token) throw new Error(t.authTryAgain)
      await respondToSellerOrder(orderId, accept, token)
      setNotificationPanelOpen(false)
      setDashboardNotice(accept ? t.orderAccepted : t.orderRejected)
      setSiteNotification((current) => {
        if (current?.orderId !== orderId) return current
        const nextPendingOrder = notificationOrders.sellerOrders.find((order) => order.id !== orderId && order.order_status === 'pending')
        return nextPendingOrder ? { type: 'new_seller_order', orderId: nextPendingOrder.id } : null
      })
      setDashboardRefresh((current) => current + 1)
      if (accept) {
        setSellerOrderFilter('accepted')
        navigate('dashboard')
        navigateDashboardView('incoming-orders')
      }
    } catch (error) {
      setDashboardError(error.message || t.authTryAgain)
    } finally {
      setDashboardAction('')
    }
  }

  async function beginSellerDelivery(orderId, estimatedDeliveryInput) {
    const estimatedDeliveryAt = new Date(estimatedDeliveryInput)
    if (!estimatedDeliveryInput || Number.isNaN(estimatedDeliveryAt.getTime()) || estimatedDeliveryAt <= new Date()) {
      setDashboardError(t.chooseFutureEta)
      return
    }

    setDashboardAction(orderId)
    setDashboardError('')
    setDashboardNotice('')
    try {
      const token = await getAccessToken()
      if (!token) throw new Error(t.authTryAgain)
      await startSellerDelivery(orderId, estimatedDeliveryAt.toISOString(), token)
      setDashboardNotice(t.orderShippedNotice)
      setDashboardRefresh((current) => current + 1)
    } catch (error) {
      setDashboardError(error.message || t.authTryAgain)
    } finally {
      setDashboardAction('')
    }
  }

  async function markSellerDeliveryAsHalfway(orderId) {
    setDashboardAction(orderId)
    setDashboardError('')
    setDashboardNotice('')
    try {
      const token = await getAccessToken()
      if (!token) throw new Error(t.authTryAgain)
      await markSellerDeliveryHalfway(orderId, token)
      setDashboardNotice(t.orderHalfwayNotice)
      setDashboardRefresh((current) => current + 1)
    } catch (error) {
      setDashboardError(error.message || t.authTryAgain)
    } finally {
      setDashboardAction('')
    }
  }

  async function finishSellerDelivery(orderId) {
    setDashboardAction(orderId)
    setDashboardError('')
    setDashboardNotice('')
    try {
      const token = await getAccessToken()
      if (!token) throw new Error(t.authTryAgain)
      await completeSellerDelivery(orderId, token)
      setDashboardNotice(t.deliveryCompleted)
      setDashboardRefresh((current) => current + 1)
    } catch (error) {
      setDashboardError(error.message || t.authTryAgain)
    } finally {
      setDashboardAction('')
    }
  }

  async function submitListing(event) {
    event.preventDefault()
    if (!authUser) {
      setRedirectAfterAuth('listing')
      openAuth('login')
      return
    }
    if (!supabaseConfigured) {
      setListingError(t.authSetup)
      return
    }
    if (!previewFile || (draft.itemType === 'digital' && !digitalFile)) {
      setListingError(t.requiredFields)
      return
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(previewFile.type) || previewFile.size > 5 * 1024 * 1024) {
      setListingError(t.invalidPreview)
      return
    }
    if (draft.itemType === 'digital' && (digitalFile.type !== 'application/pdf' || digitalFile.size > 20 * 1024 * 1024)) {
      setListingError(t.invalidDigitalFile)
      return
    }

    setListingBusy(true)
    setListingError('')
    try {
      const accessToken = await getAccessToken()
      if (!accessToken) throw new Error(t.authTryAgain)
      const [createdProduct] = await createPendingProduct({
        ...draft,
        sellerId: authUser.id,
      }, accessToken)
      if (!createdProduct?.id) throw new Error('The listing could not be saved. Please try again.')
      const uploadToken = await getAccessToken()
      if (!uploadToken) throw new Error(t.authTryAgain)
      const uploaded = await uploadListingAssets({
        productId: createdProduct.id,
        preview: previewFile,
        digitalFile,
        itemType: draft.itemType,
        token: uploadToken,
      })
      setMarketProducts((current) => [
        mapPublicProduct({
          ...draft,
          id: createdProduct.id,
          price: Number(draft.price),
          preview_url: uploaded.preview_url,
          created_at: new Date().toISOString(),
        }),
        ...current.filter((product) => product.id !== createdProduct.id),
      ])
      setDashboardRefresh((current) => current + 1)
      setListingSuccess(true)
      setToast(t.listingSubmitted)
    } catch (error) {
      setListingError(error.message || t.authTryAgain)
    } finally {
      setListingBusy(false)
    }
  }

  function ProductCard({ product }) {
    const name = language === 'hi' ? product.nameHi : product.name
    const description = language === 'hi' ? product.descriptionHi : product.description
    const type = language === 'hi' ? product.typeHi : product.type
    return (
      <article className="product-card">
        <button className="product-image-button" type="button" onClick={() => openProduct(product)} aria-label={`${t.details}: ${name}`}>
          <img className="product-image" src={product.image} alt={product.imageAlt} loading="lazy" />
          <span className="reviewed-badge"><Icon name="sparkle" size={13} /> {supabaseConfigured ? t.verified : t.statusSetup}</span>
        </button>
        <div className="product-card-body">
          <div className="product-meta"><span>{type}</span>{product.rating && <span className="rating"><Icon name="star" size={13} /> {product.rating}</span>}</div>
          <button type="button" className="product-name" onClick={() => openProduct(product)}>{name}</button>
          <p className="product-description">{description}</p>
          <div className="product-card-bottom">
            <strong>{money(product.price)}</strong>
            <button type="button" className="icon-button add-button" onClick={() => addToCart(product)} aria-label={`${t.addCart}: ${name}`}><Icon name="cart" size={17} /></button>
          </div>
        </div>
      </article>
    )
  }

  function CategoryCard({ name }) {
    const config = {
      artworks: { art: 'category-art', icon: '✳', count: '01' },
      notes: { art: 'category-notes', icon: '▤', count: '02' },
      projects: { art: 'category-projects', icon: '◉', count: '03' },
    }[name]
    return (
      <button className={`category-card ${config.art}`} type="button" onClick={() => { setCategory(name); navigate('market') }}>
        <span className="category-card-number">{config.count} / 03</span>
        <span className="category-art-symbol" aria-hidden="true">{config.icon}</span>
        <span className="category-card-copy"><strong>{t[name]}</strong><small>{t[`${name}Desc`]}</small></span>
        <span className="category-arrow"><Icon name="arrow" size={18} /></span>
      </button>
    )
  }

  function Header() {
    const pendingSellerRequests = notificationOrders.sellerOrders.filter((order) => order.order_status === 'pending')
    const notificationCount = pendingSellerRequests.length
      + (siteNotification && siteNotification.type !== 'new_seller_order' ? 1 : 0)
      + (siteNotification?.type === 'new_seller_order' && pendingSellerRequests.length === 0 ? 1 : 0)
    const isAdmin = profileData?.role === 'admin' || dashboardData.profile?.role === 'admin'
    const alertOrder = siteNotification
      ? [...notificationOrders.sellerOrders, ...notificationOrders.buyerOrders].find((order) => order.id === siteNotification.orderId)
      : null
    const alertMessage = siteNotification?.type === 'new_seller_order'
      ? t.newOrderNotification
      : siteNotification?.type === 'buyer_cancelled'
        ? t.buyerCancelledNotice
        : siteNotification?.type === 'buyer_completed'
          ? t.buyerCompletedNotice
        : siteNotification?.type === 'buyer_cancelled_by_me'
          ? t.orderCancelled
          : siteNotification?.type === 'order_accepted'
            ? t.orderAcceptedNotice
            : siteNotification?.type === 'order_declined'
              ? t.orderDeclinedNotice
              : siteNotification?.type === 'order_shipped'
                ? t.orderShippedNotice
                : siteNotification?.type === 'order_halfway'
                  ? t.orderHalfwayNotice
                : siteNotification?.type === 'order_delivered'
                  ? t.orderDeliveredNotice
                : ''
    const openAlertOrder = () => {
      const sellerAlert = siteNotification?.type === 'new_seller_order'
        || siteNotification?.type === 'buyer_cancelled'
        || siteNotification?.type === 'buyer_completed'
      setSiteNotification(null)
      setNotificationPanelOpen(false)
      setSellerOrderFilter(siteNotification?.type === 'new_seller_order' ? 'requests' : 'accepted')
      navigate('dashboard')
      navigateDashboardView(sellerAlert ? 'incoming-orders' : isAdmin ? 'admin' : 'buyer-orders')
    }
    const openOrderRequests = () => {
      setNotificationPanelOpen(false)
      setSellerOrderFilter('requests')
      navigate('dashboard')
      navigateDashboardView(isAdmin ? 'admin' : 'incoming-orders')
    }

    return (
      <header className="site-header">
        {siteNotification && (
          <div className={`top-notification ${siteNotification.type === 'new_seller_order' ? 'is-priority' : ''}`} role="status">
            <div className="top-notification-copy">
              <strong>{alertMessage}</strong>
              <span>
                {alertOrder
                  ? `${alertOrder.shipping_name} · ${money(Number(alertOrder.total_amount))} · ${t.orderId}: ${alertOrder.id}`
                  : `${t.orderId}: ${siteNotification.orderId}`}
              </span>
            </div>
            <div className="top-notification-actions">
              {siteNotification.type === 'new_seller_order' ? (
                <>
                  <button className="button-primary" type="button" disabled={dashboardAction === siteNotification.orderId} onClick={() => respondToOrder(siteNotification.orderId, true)}>{dashboardAction === siteNotification.orderId ? '…' : t.acceptOrder}</button>
                  <button className="button-secondary" type="button" disabled={dashboardAction === siteNotification.orderId} onClick={() => respondToOrder(siteNotification.orderId, false)}>{t.rejectOrder}</button>
                </>
              ) : (
                <button className="button-secondary" type="button" onClick={openAlertOrder}>{t.viewOrder}</button>
              )}
              <button className="top-notification-close" type="button" aria-label={t.close} onClick={() => setSiteNotification(null)}><Icon name="close" size={16} /></button>
            </div>
          </div>
        )}
        <div className="header-inner">
          <button className="brand" type="button" onClick={() => navigate('home')} aria-label="Artrekha home">
            <span className="brand-symbol"><span /><span /><span /></span>
            <span>Art<span className="brand-accent">rekha</span></span>
          </button>
          <nav className="main-nav" aria-label="Main navigation">
            <button type="button" className={page === 'home' ? 'nav-link active' : 'nav-link'} onClick={() => navigate('home')}>{t.navHome}</button>
            <button type="button" className={page === 'market' ? 'nav-link active' : 'nav-link'} onClick={() => { setCategory('all'); navigate('market') }}>{t.navExplore}</button>
            <button type="button" className={page === 'sell' ? 'nav-link active' : 'nav-link'} onClick={() => navigate('sell')}>{t.navSell}</button>
          </nav>
          <div className="header-actions">
            {authUser && (
              <div className="header-notification-wrap">
                <button
                  className="icon-button notification-button"
                  type="button"
                  aria-label={`${t.notifications}${notificationCount ? `, ${notificationCount}` : ''}`}
                  aria-expanded={notificationPanelOpen}
                  aria-haspopup="dialog"
                  onClick={() => setNotificationPanelOpen((current) => !current)}
                >
                  <Icon name="bell" size={19} />
                  {notificationCount > 0 && <span className="notification-count">{notificationCount > 99 ? '99+' : notificationCount}</span>}
                </button>
                {notificationPanelOpen && (
                  <section className="notification-popover" role="dialog" aria-label={t.notifications}>
                    <div className="notification-popover-heading">
                      <strong>{t.notifications}</strong>
                      <button className="icon-button" type="button" aria-label={t.close} onClick={() => setNotificationPanelOpen(false)}><Icon name="close" size={16} /></button>
                    </div>
                    {pendingSellerRequests.length > 0 ? (
                      <div className="notification-popover-list">
                        {pendingSellerRequests.slice(0, 5).map((order) => (
                          <article className="notification-popover-item" key={order.id}>
                            <span className="notification-item-dot" />
                            <div className="notification-item-copy">
                              <strong>{t.newOrderNotification}</strong>
                              <span>{order.shipping_name} · {money(Number(order.total_amount))}</span>
                              <small>{t.orderId}: {order.id}</small>
                            </div>
                            <button className="notification-review-button" type="button" onClick={openOrderRequests}>{t.reviewRequest}</button>
                          </article>
                        ))}
                      </div>
                    ) : siteNotification ? (
                      <button className="notification-popover-status" type="button" onClick={openAlertOrder}>
                        <strong>{alertMessage}</strong>
                        <span>{alertOrder ? `${alertOrder.shipping_name} · ${money(Number(alertOrder.total_amount))}` : `${t.orderId}: ${siteNotification.orderId}`}</span>
                        <small>{t.viewOrder}</small>
                      </button>
                    ) : <p className="notification-empty">{t.noNotifications}</p>}
                    <button className="notification-popover-footer" type="button" onClick={openOrderRequests}>{isAdmin ? t.adminDashboard : t.viewOrderRequests}<Icon name="arrow" size={15} /></button>
                  </section>
                )}
              </div>
            )}
            <button className="header-cart" type="button" onClick={() => navigate('cart')} aria-label={`${t.cart}${cartCount ? `, ${cartCount} items` : ''}`}>
              <Icon name="cart" size={18} /><span>{t.cart}</span>{cartCount > 0 && <span className="cart-count">{cartCount}</span>}
            </button>
            {authUser
              ? <button className="sign-in-button header-profile-button" type="button" onClick={() => navigate('profile')}><Icon name="user" size={16} /><span>{t.profile}</span></button>
              : <button className="sign-in-button" type="button" onClick={() => openAuth('login')}>{t.signIn}</button>}
            <div className="header-menu-wrap">
              <button
                className="icon-button more-menu-button"
                type="button"
                aria-label={t.moreOptions}
                aria-expanded={moreMenu}
                aria-haspopup="menu"
                onClick={() => setMoreMenu((current) => !current)}
              >
                <Icon name="more" size={20} />
              </button>
              {moreMenu && (
                <div className="header-overflow-menu" role="menu">
                  <button type="button" role="menuitem" onClick={() => navigate('listing')}>{t.addListing}</button>
                  <button type="button" role="menuitem" onClick={() => { setTheme(theme === 'light' ? 'dark' : 'light'); setMoreMenu(false) }}>
                    <Icon name={theme === 'light' ? 'moon' : 'sun'} size={16} />{theme === 'light' ? t.darkMode : t.lightMode}
                  </button>
                  <button type="button" role="menuitem" onClick={() => { setLanguage(language === 'en' ? 'hi' : 'en'); setMoreMenu(false) }}>
                    {language === 'en' ? t.hindi : t.english}
                  </button>
                  <span className="header-menu-divider" />
                  <button type="button" role="menuitem" onClick={() => navigate('contact')}>{t.contact}</button>
                  <button type="button" role="menuitem" onClick={() => navigate('about')}>{t.about}</button>
                  <button type="button" role="menuitem" onClick={() => navigate('help')}>{t.help}</button>
                  <button type="button" role="menuitem" onClick={() => navigate('developer')}>{t.developerLabel}</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
    )
  }

  function Footer() {
    return (
      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <button className="brand" type="button" onClick={() => navigate('home')}>
              <span className="brand-symbol"><span /><span /><span /></span>
              <span>Art<span className="brand-accent">rekha</span></span>
            </button>
            <p>{t.legal}</p>
          </div>
          <div className="footer-links">
            <button type="button" onClick={() => navigate('about')}>{t.about}</button>
            <button type="button" onClick={() => navigate('contact')}>{t.contact}</button>
            <button type="button" onClick={() => navigate('help')}>{t.help}</button>
            <button type="button" onClick={() => navigate('developer')}>{t.developerLabel}</button>
            <button type="button" onClick={() => authUser ? navigate('dashboard') : openAuth('login')}>{t.dashboard}</button>
          </div>
          <span className={`footer-backend ${supabaseConfigured ? 'backend-configured' : ''}`}><i />{supabaseConfigured ? t.backendReady : t.backendMissing}</span>
          <span className="footer-copy">© Artrekha 2026</span>
        </div>
      </footer>
    )
  }

  function ProductGrid({ items }) {
    if (items.length === 0) return <div className="empty-search"><span className="empty-search-icon"><Icon name="search" size={24} /></span><h3>{t.noResults}</h3><p>{t.noResultsText}</p></div>
    return <div className="product-grid">{items.map((product) => <ProductCard key={product.id} product={product} />)}</div>
  }

  function HomePage() {
    return (
      <main className="page-main home-page">
        <section className="home-hero">
          <div className="hero-copy">
            <span className="eyebrow"><span className="eyebrow-dot" /> {t.hindiTagline}</span>
            <h1>{t.intro}</h1>
            <p>{t.introText}</p>
            <div className="hero-actions">
              <button className="button-primary" type="button" onClick={() => { setCategory('all'); navigate('market') }}>{t.browse}<Icon name="arrow" size={17} /></button>
              <button className="hero-secondary-action" type="button" onClick={() => navigate('sell')}>{t.startSelling}<Icon name="arrow" size={16} /></button>
            </div>
            <div className="hero-tagline"><span className="hero-tagline-rule" />{t.tagline}</div>
          </div>
          <div className="hero-photo-wrap">
            <img className="hero-photo" src="/illustrations/studio.svg" alt="A student painting at a sunny art table" />
            <div className="hero-note"><span className="hero-note-star">✳</span><span>Made with<br />a little heart.</span></div>
            <div className="hero-photo-caption"><span className="caption-dot" />GOOD THINGS, MADE BY STUDENTS</div>
          </div>
        </section>
        <section className="home-value-strip" aria-label={t.marketplace}>
          <div><span className="home-value-icon"><Icon name="sparkle" size={17} /></span><span>{t.madeByStudents}</span></div>
          <div><span className="home-value-icon"><Icon name="heart" size={17} /></span><span>{t.thoughtfullyFound}</span></div>
          <div><span className="home-value-icon"><Icon name="bag" size={17} /></span><span>{t.cashOnDeliveryOrders}</span></div>
          <div><span className="home-value-icon"><Icon name="star" size={16} /></span><span>
            {platformRatingError
              ? t.platformRatingUnavailable
              : platformRating?.rating_count > 0
                ? `${t.platformRatingSummary}: ${Number(platformRating.average_rating).toFixed(1)} · ${platformRating.rating_count} ${t.platformRatingCount}`
                : t.platformRatingEmpty}
          </span></div>
        </section>
        <section className="home-actions" aria-label="Explore Artrekha">
          <button type="button" className="action-card action-buy" onClick={() => { setCategory('all'); navigate('market') }}>
            <span className="action-card-top"><span className="action-icon"><Icon name="bag" size={21} /></span><span>01 — FIND SOMETHING GOOD</span></span>
            <span className="action-card-title">{t.buyProducts}</span>
            <span className="action-card-description">{t.buyDesc}</span>
            <span className="action-card-link">{t.browse} <Icon name="arrow" size={18} /></span>
          </button>
          <button type="button" className="action-card action-sell" onClick={() => navigate('sell')}>
            <span className="action-card-top"><span className="action-icon"><Icon name="sparkle" size={21} /></span><span>02 — MAKE IT YOURS</span></span>
            <span className="action-card-title">{t.startSelling}</span>
            <span className="action-card-description">{t.sellDesc}</span>
            <span className="action-card-link">{t.listProducts} <Icon name="arrow" size={18} /></span>
          </button>
        </section>
        {!supabaseConfigured && <p className="preview-notice">{t.listingPreview}</p>}
        <section className="home-categories">
          <div className="section-heading">
            <div><span className="eyebrow muted-eyebrow">{t.categoryEyebrow}</span><h2>{t.categoryTitle}</h2></div>
            <button className="text-link" type="button" onClick={() => navigate('market')}>{t.viewAll} <Icon name="arrow" size={17} /></button>
          </div>
          <div className="category-grid">{categories.map((name) => <CategoryCard key={name} name={name} />)}</div>
        </section>
        <section className="featured-section">
          <div className="section-heading"><div><span className="eyebrow muted-eyebrow">{t.popularLabel}</span><h2>{t.featured}</h2></div><button className="text-link" type="button" onClick={() => navigate('market')}>{t.viewAll} <Icon name="arrow" size={17} /></button></div>
          <ProductGrid items={supabaseConfigured ? marketProducts.slice(0, 3) : products.slice(0, 3)} />
        </section>
      </main>
    )
  }

  function MarketPage() {
    return (
      <main className="page-main inner-page">
        <div className="page-intro-row"><div><button className="back-link" type="button" onClick={() => navigate('home')}><Icon name="back" size={16} /> {t.home}</button><span className="eyebrow muted-eyebrow">{t.marketplace}</span><h1>{t.categoryTitle}</h1><p>{t.categoryText}</p></div><span className="page-index">01 — 03</span></div>
        <div className="category-grid market-category-grid">{categories.map((name) => <CategoryCard key={name} name={name} />)}</div>
        <section className="market-results">
          <div className="market-toolbar">
            <div><span className="eyebrow muted-eyebrow">{t.featured}</span><h2>{category === 'all' ? t.marketplace : t[category]}</h2></div>
            <div className="market-controls">
              <label className="market-search"><Icon name="search" size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t.search} aria-label={t.search} /><span className="sr-only">{t.search}</span></label>
              <label className="sort-select"><span className="sr-only">{t.sortPopular}</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="popular">{t.sortPopular}</option><option value="newest">{t.sortNewest}</option><option value="low">{t.sortLow}</option><option value="high">{t.sortHigh}</option></select></label>
            </div>
          </div>
          {catalogError && <p className="catalog-error" role="alert">{catalogError}</p>}
          {!supabaseConfigured && <p className="preview-notice">{t.listingPreview}</p>}
          <div className="filter-row"><button type="button" className={category === 'all' ? 'filter-chip selected' : 'filter-chip'} onClick={() => setCategory('all')}>{t.allCategories}</button>{categories.map((name) => <button key={name} type="button" className={category === name ? 'filter-chip selected' : 'filter-chip'} onClick={() => setCategory(name)}>{t[name]}</button>)}<span className="result-count">{catalogLoading ? '…' : `${visibleProducts.length} ${t.results}`}</span></div>
          {catalogLoading ? <div className="catalog-loading" role="status">{t.statusSetup}…</div> : <ProductGrid items={visibleProducts} />}
        </section>
      </main>
    )
  }

  function ProductPage() {
    if (!selectedProduct) return <MarketPage />
    const name = language === 'hi' ? selectedProduct.nameHi : selectedProduct.name
    const description = language === 'hi' ? selectedProduct.descriptionHi : selectedProduct.description
    const type = language === 'hi' ? selectedProduct.typeHi : selectedProduct.type
    return (
      <main className="page-main inner-page product-page">
        <button className="back-link" type="button" onClick={() => navigate('market')}><Icon name="back" size={16} /> {t.marketplace}</button>
        <div className="product-detail-layout">
          <div className="detail-image-wrap"><img src={selectedProduct.image} alt={selectedProduct.imageAlt} /><span className="reviewed-badge detail-badge"><Icon name="sparkle" size={13} /> {t.verified}</span></div>
          <div className="detail-copy">
            <span className="eyebrow muted-eyebrow">{t.detailsTitle}</span>
            <div className="detail-type">{type}{selectedProduct.rating && <span className="detail-rating"><Icon name="star" size={14} /> {selectedProduct.rating}</span>}</div>
            <h1>{name}</h1>
            <p className="detail-description">{description}</p>
            <strong className="detail-price">{money(selectedProduct.price)}</strong>
            <div className="detail-specs">
              <div><span>{t.category}</span><strong>{t[selectedProduct.category]}</strong></div>
              <div><span>{t.productType}</span><strong>{selectedProduct.format === 'Digital' ? t.digital : t.physical}</strong></div>
              <div><span>{t.availability}</span><strong className="availability"><i />{t.available}</strong></div>
            </div>
            <div className="detail-actions"><button type="button" className="button-primary" onClick={() => { addToCart(selectedProduct); navigate('cart') }}>{t.buyNow} <Icon name="arrow" size={17} /></button><button type="button" className="button-secondary" onClick={() => addToCart(selectedProduct)}><Icon name="cart" size={17} /> {t.addCart}</button></div>
            <p className="privacy-note"><Icon name="shield" size={16} />{selectedProduct.format === 'Digital' ? t.digitalNote : t.secureNote}</p>
          </div>
        </div>
      </main>
    )
  }

  function CartPage() {
    return (
      <main className="page-main inner-page">
        <button className="back-link" type="button" onClick={() => navigate('market')}><Icon name="back" size={16} /> {t.continueShopping}</button>
        <div className="page-intro-row cart-intro"><div><span className="eyebrow muted-eyebrow">{t.marketplace}</span><h1>{t.cartTitle} <span className="cart-title-count">({cartCount})</span></h1></div></div>
        {cartItems.length === 0 ? <div className="empty-cart"><span className="empty-cart-icon"><Icon name="bag" size={28} /></span><h2>{t.cartEmpty}</h2><p>{t.cartEmptyText}</p><button className="button-primary" type="button" onClick={() => navigate('market')}>{t.continueShopping} <Icon name="arrow" size={17} /></button></div> : (
          <div className="cart-layout"><div className="cart-item-list">{cartItems.map(({ product, quantity }) => <article className="cart-item" key={product.id}><button className="cart-item-image" type="button" onClick={() => openProduct(product)}><img src={product.image} alt={product.imageAlt} /></button><div className="cart-item-info"><span>{language === 'hi' ? product.typeHi : product.type}</span><button type="button" className="cart-item-name" onClick={() => openProduct(product)}>{language === 'hi' ? product.nameHi : product.name}</button><strong>{money(product.price)}</strong><button className="remove-link" type="button" onClick={() => { setCartState((state) => state.key !== cartKey ? state : { key: cartKey, items: state.items.filter((item) => item.id !== product.id) }); setToast(t.toastRemoved) }}>{t.remove}</button></div><div className="quantity-control"><button type="button" aria-label="Decrease quantity" onClick={() => updateQuantity(product.id, -1)}>−</button><span>{quantity}</span><button type="button" aria-label="Increase quantity" onClick={() => updateQuantity(product.id, 1)}>+</button></div><strong className="cart-line-total">{money(product.price * quantity)}</strong></article>)}</div><aside className="order-summary"><h2>{t.orderSummary}</h2><div className="summary-line"><span>{t.subtotal}</span><span>{money(subtotal)}</span></div><div className="summary-line"><span>{t.shipping}</span><span className="summary-muted">{t.shownAtCheckout}</span></div><div className="summary-divider" /><div className="summary-line summary-total"><strong>{t.total}</strong><strong>{money(subtotal)}</strong></div>          {catalogError && <p className="catalog-error" role="alert">{catalogError}</p>}
          <button className="button-primary checkout-button" type="button" disabled={catalogLoading || Boolean(catalogError)} onClick={() => navigate('checkout')}>{t.checkout} <Icon name="arrow" size={17} /></button><p className="summary-safe"><Icon name="shield" size={15} />{t.secureNote}</p></aside></div>
        )}
      </main>
    )
  }

  function CheckoutPage() {
    if (checkoutConfirmation) {
      const { items, orderIds } = checkoutConfirmation
      const confirmationTotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0)
      return (
        <main className="page-main inner-page checkout-page">
          <section className="order-confirmation" role="status">
            <span className="order-confirmation-icon"><Icon name="bag" size={30} /></span>
            <span className="eyebrow muted-eyebrow">{t.marketplace}</span>
            <h1>{t.orderRequestSent}</h1>
            <p>{t.paymentInfo}</p>
            <div className="order-confirmation-ids">
              <strong>{t.orderId}</strong>
              {(orderIds || []).map((orderId) => <span key={orderId}>{orderId}</span>)}
            </div>
            <div className="order-confirmation-products">
              {items.map(({ product, quantity }) => (
                <article className="order-confirmation-product" key={product.id}>
                  <img src={product.image} alt={product.imageAlt} />
                  <span>{language === 'hi' ? product.nameHi : product.name}<small>× {quantity}</small></span>
                  <strong>{money(product.price * quantity)}</strong>
                </article>
              ))}
            </div>
            <div className="summary-line summary-total"><strong>{t.orderTotal}</strong><strong>{money(confirmationTotal)}</strong></div>
            <div className="order-confirmation-actions">
              <button className="button-primary" type="button" onClick={() => navigate('dashboard')}>{t.dashboard} <Icon name="arrow" size={17} /></button>
              <button className="button-secondary" type="button" onClick={() => navigate('market')}>{t.continueShopping}</button>
            </div>
          </section>
        </main>
      )
    }

    return (
      <main className="page-main inner-page checkout-page">
        <button className="back-link" type="button" onClick={() => navigate('cart')}><Icon name="back" size={16} /> {t.backCart}</button>
        <div className="page-intro-row cart-intro"><div><span className="eyebrow muted-eyebrow">{t.marketplace}</span><h1>{t.checkoutTitle}</h1></div></div>
        <div className="checkout-layout">
          {authUser ? (
            <form className="checkout-form" onSubmit={submitOrderRequest}>
              <h2>{t.deliveryDetails}</h2>
              {checkoutError && <p className="auth-feedback auth-failure" role="alert">{checkoutError}</p>}
              {catalogError && <p className="catalog-error" role="alert">{catalogError}</p>}
              <div className="form-grid">
                <label className="form-field"><span>{t.fullName}</span><input required autoComplete="name" value={checkoutForm.name} onChange={(event) => setCheckoutForm({ ...checkoutForm, name: event.target.value })} /></label>
                <label className="form-field"><span>{t.phone}</span><input required autoComplete="tel" type="tel" value={checkoutForm.phone} onChange={(event) => setCheckoutForm({ ...checkoutForm, phone: event.target.value })} /></label>
                <label className="form-field full-field"><span>{t.address}</span><input required autoComplete="street-address" value={checkoutForm.address} onChange={(event) => setCheckoutForm({ ...checkoutForm, address: event.target.value })} /></label>
                <div className="checkout-location full-field">
                  <button className="button-secondary" type="button" onClick={requestCheckoutLocation} disabled={checkoutLocationBusy}>
                    {checkoutLocationBusy ? '…' : t.useLocation}
                  </button>
                  <p>{checkoutForm.latitude === null ? t.locationOptional : `${t.locationAdded} · ${t.locationAccuracy}: ±${Math.round(checkoutForm.locationAccuracy)} m`}</p>
                </div>
                <label className="form-field"><span>{t.district}</span><input required value={checkoutForm.district} onChange={(event) => setCheckoutForm({ ...checkoutForm, district: event.target.value })} /></label>
                <label className="form-field"><span>{t.city}</span><input required autoComplete="address-level2" value={checkoutForm.city} onChange={(event) => setCheckoutForm({ ...checkoutForm, city: event.target.value })} /></label>
                <label className="form-field"><span>{t.postal}</span><input required autoComplete="postal-code" inputMode="numeric" value={checkoutForm.postalCode} onChange={(event) => setCheckoutForm({ ...checkoutForm, postalCode: event.target.value })} /></label>
              </div>
              <div className="payment-pending"><span className="pending-icon"><Icon name="shield" size={19} /></span><div><strong>{t.paymentPending}</strong><p>{t.paymentInfo}</p></div></div>
              <button className="button-primary checkout-button" type="submit" disabled={checkoutBusy || catalogLoading || Boolean(catalogError) || cartItems.length === 0}>{checkoutBusy ? '…' : t.placeOrder} <Icon name="arrow" size={17} /></button>
            </form>
          ) : (
            <div className="listing-auth-required"><p>{t.accountRequired}</p><button className="button-primary" type="button" onClick={() => { setRedirectAfterAuth('checkout'); openAuth('login') }}>{t.signIn} <Icon name="arrow" size={17} /></button></div>
          )}
          <aside className="order-summary checkout-summary">
            <h2>{t.orderSummary}</h2>
            {cartItems.map(({ product, quantity }) => <div className="checkout-product" key={product.id}><img src={product.image} alt="" /><span>{language === 'hi' ? product.nameHi : product.name}<small>× {quantity}</small></span><strong>{money(product.price * quantity)}</strong></div>)}
            <div className="summary-divider" />
            <div className="summary-line"><span>{t.subtotal}</span><span>{money(subtotal)}</span></div>
            <div className="summary-line"><span>{t.shipping}</span><span className="summary-muted">{t.shownAtCheckout}</span></div>
            <div className="summary-divider" />
            <div className="summary-line summary-total"><strong>{t.total}</strong><strong>{money(subtotal)}</strong></div>
          </aside>
        </div>
      </main>
    )
  }

  function SellPage() {
    return (
      <main className="page-main inner-page sell-page">
        <section className="sell-intro"><div className="sell-copy"><span className="eyebrow"><span className="eyebrow-dot" />{t.navSell}</span><h1>{t.sellTitle}</h1><p>{t.sellText}</p><button className="button-primary" type="button" onClick={() => { if (authUser) navigate('listing'); else { setRedirectAfterAuth('listing'); openAuth('login') } }}>{t.startListing} <Icon name="arrow" size={17} /></button></div><div className="sell-art"><img src="/illustrations/studio.svg" alt="Creative work laid out on a desk" /><span className="sell-art-stamp">MADE<br />BY YOU<br /><b>✳</b></span></div></section>
        <section className="sell-steps"><span className="eyebrow muted-eyebrow">{t.howItWorks}</span><div className="sell-step-grid"><div><span>01</span><p>{t.sellStep1}</p></div><div><span>02</span><p>{t.sellStep2}</p></div><div><span>03</span><p>{t.sellStep3}</p></div></div></section>
        <section className="seller-setup-note"><span className="pending-icon"><Icon name="shield" size={19} /></span><div><strong>{t.sellerPending}</strong><p>{t.sellerInfo}</p></div><span className="setup-label"><i />{t.statusSetup}</span></section>
      </main>
    )
  }

  function AuthPage() {
    const formHeading = authMode === 'register' ? t.registerTitle
      : authMode === 'forgot' ? t.forgotPassword
        : authMode === 'reset' ? t.resetTitle
          : authMode === 'verify' ? t.verifyTitle
            : t.loginTitle

    return (
      <main className="page-main inner-page auth-page">
        <section className="auth-layout">
          <div className="auth-form-panel">
            <span className="eyebrow muted-eyebrow">{t.welcome}</span>
            <h1>{formHeading}</h1>
            <p className="auth-subtitle">{authMode === 'verify' ? t.verifyText : t.authSubtitle}</p>
            {!supabaseConfigured && <div className="auth-setup-banner" role="status">{t.authSetup}</div>}
            {authNotice && <div className="auth-feedback auth-success" role="status">{authNotice}</div>}
            {authError && <div className="auth-feedback auth-failure" role="alert">{authError}</div>}

            {authMode === 'verify' ? (
              <button className="button-primary auth-submit" type="button" onClick={() => openAuth('login')}>{t.signIn}</button>
            ) : (
              <form className="auth-form" onSubmit={submitAuth}>
                {authMode === 'register' && <>
                  <label className="form-field"><span>{t.name}</span><input autoComplete="name" name="name" required value={authForm.name} onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })} /></label>
                  <label className="form-field"><span>{t.phone}</span><input autoComplete="tel" name="phone" type="tel" required value={authForm.phone} onChange={(event) => setAuthForm({ ...authForm, phone: event.target.value })} /></label>
                </>}
                {authMode !== 'reset' && <label className="form-field"><span>{t.email}</span><input autoComplete="email" name="email" type="email" required value={authForm.email} onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })} /></label>}
                {(authMode === 'login' || authMode === 'register' || authMode === 'reset') && <>
                  <label className="form-field"><span>{t.password}</span><input autoComplete={authMode === 'register' ? 'new-password' : 'current-password'} name="password" type="password" minLength="8" required value={authForm.password} onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })} /></label>
                  {(authMode === 'register' || authMode === 'reset') && <label className="form-field"><span>{t.confirmPassword}</span><input autoComplete="new-password" name="confirm-password" type="password" minLength="8" required value={authForm.confirmPassword} onChange={(event) => setAuthForm({ ...authForm, confirmPassword: event.target.value })} /></label>}
                </>}
                {authMode === 'register' && <label className="terms-field"><input type="checkbox" checked={authForm.acceptedTerms} onChange={(event) => setAuthForm({ ...authForm, acceptedTerms: event.target.checked })} /><span>{t.terms}</span></label>}
                <button className="button-primary auth-submit" type="submit" disabled={authBusy || !supabaseConfigured}>{authBusy ? '…' : authMode === 'register' ? t.createAccount : authMode === 'forgot' ? t.sendReset : authMode === 'reset' ? t.resetTitle : t.signIn}<Icon name="arrow" size={17} /></button>
              </form>
            )}

            <div className="auth-switches">
              {authMode === 'login' && <>
                <button type="button" onClick={() => openAuth('forgot')}>{t.forgotPassword}</button>
                <p>{t.noAccount} <button type="button" onClick={() => openAuth('register')}>{t.createAccount}</button></p>
              </>}
              {(authMode === 'register' || authMode === 'forgot' || authMode === 'reset' || authMode === 'verify') && <p>{t.haveAccount} <button type="button" onClick={() => openAuth('login')}>{t.signIn}</button></p>}
            </div>
          </div>
          <aside className="auth-side-panel">
            <img src="/illustrations/studio.svg" alt="A bright studio filled with student artwork" />
            <div className="auth-side-overlay"><span>ARTREKHA</span><strong>{t.tagline}</strong><small>{t.hindiTagline}</small></div>
          </aside>
        </section>
      </main>
    )
  }

  function formatDeliveryDate(value) {
    if (!value) return ''
    const date = new Date(value)
    return Number.isNaN(date.getTime())
      ? ''
      : date.toLocaleString(language === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short' })
  }

  function DashboardPage() {
    const acceptedSellerStatuses = ['confirmed', 'processing', 'shipped', 'delivered', 'completed']
    const pendingSellerOrders = dashboardData.sellerOrders.filter((order) => order.order_status === 'pending')
    const acceptedSellerOrders = dashboardData.sellerOrders.filter((order) => acceptedSellerStatuses.includes(order.order_status))
    const sellerOrdersForView = dashboardData.sellerOrders.filter((order) => sellerOrderFilter === 'all'
      || (sellerOrderFilter === 'accepted' ? acceptedSellerStatuses.includes(order.order_status) : order.order_status === 'pending'))
    const isAdmin = dashboardData.profile?.role === 'admin'
    const pendingAdminProducts = dashboardData.adminProducts.filter((product) => product.status === 'pending')
    const formatAdminDate = (value) => {
      if (!value) return t.notProvided
      const date = new Date(value)
      return Number.isNaN(date.getTime()) ? t.notProvided : date.toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN')
    }
    const statusLabel = (status) => status === 'confirmed'
      ? t.requestConfirmed
      : status === 'cancelled_by_buyer'
        ? t.cancelledByBuyer
      : status === 'cancelled'
        ? t.requestDeclined
        : status === 'shipped'
          ? t.orderShipped
          : status === 'delivered'
            ? t.orderDelivered
            : status === 'completed'
              ? t.orderComplete
            : t.requestPending
    const deliveryStageLabel = (stage) => stage === 'accepted'
      ? t.deliveryAccepted
      : stage === 'on_the_way'
        ? t.deliveryOnWay
        : stage === 'halfway'
          ? t.deliveryHalfway
          : stage === 'arrived'
            ? t.deliveryArrived
            : stage === 'completed'
              ? t.orderComplete
              : t.deliveryNotStarted

    return (
      <main className="page-main inner-page dashboard-page">
        <div className="page-intro-row">
          <div>
            <span className="eyebrow muted-eyebrow">{t.welcome}</span>
            <h1>{dashboardView === 'admin'
              ? t.adminDashboard
              : dashboardView === 'overview'
              ? (authUser ? `${t.dashboard}, ${authUser.user_metadata?.full_name || authUser.email}` : t.dashboard)
              : dashboardView === 'listings' ? t.myListings : dashboardView === 'incoming-orders' ? t.incomingOrders : t.buyerOrders}</h1>
            <p>{dashboardView === 'overview' || dashboardView === 'admin' ? t.dashboardIntro : authUser ? `${t.signedInAs} ${authUser.email}` : t.accountRequired}</p>
          </div>
          {authUser
            ? <div className="dashboard-header-actions">
              {dashboardView === 'overview' && <button className="button-primary" type="button" onClick={() => { setListingSuccess(false); setListingError(''); navigate('listing') }}>{t.startListing}<Icon name="arrow" size={16} /></button>}
              <button className="button-secondary" type="button" onClick={handleSignOut}>{t.signOut}</button>
            </div>
            : <button className="button-primary" type="button" onClick={() => openAuth('login')}>{t.signIn} <Icon name="arrow" size={17} /></button>}
        </div>
        {dashboardNotice && <p className="auth-feedback dashboard-notice" role="status">{dashboardNotice}</p>}
        {dashboardError && (
          <p className="auth-feedback auth-failure" role="alert">
            {dashboardError}{' '}
            <button type="button" onClick={() => { setDashboardLoading(true); setDashboardRefresh((current) => current + 1) }}>{t.retry}</button>
          </p>
        )}
        {dashboardLoading && <div className="catalog-loading">{t.dashboardLoading}</div>}
        {authUser && !dashboardLoading && (
          <>
            {isAdmin ? (
              <nav className="dashboard-tabs is-admin" aria-label={t.dashboard}>
                <button className={dashboardView === 'admin' ? 'dashboard-tab is-active' : 'dashboard-tab'} type="button" aria-current={dashboardView === 'admin' ? 'page' : undefined} onClick={() => navigateDashboardView('admin')}>
                  <Icon name="user" size={17} /><span>{t.adminDashboard}</span><b>{pendingAdminProducts.length}</b>
                </button>
              </nav>
            ) : (
              <nav className="dashboard-tabs" aria-label={t.dashboard}>
                <button className={dashboardView === 'listings' ? 'dashboard-tab is-active' : 'dashboard-tab'} type="button" aria-current={dashboardView === 'listings' ? 'page' : undefined} onClick={() => navigateDashboardView('listings')}>
                  <Icon name="sparkle" size={17} /><span>{t.myListings}</span><b>{dashboardData.listings.length}</b>
                </button>
                <button className={dashboardView === 'incoming-orders' ? 'dashboard-tab is-active' : 'dashboard-tab'} type="button" aria-current={dashboardView === 'incoming-orders' ? 'page' : undefined} onClick={() => navigateDashboardView('incoming-orders')}>
                  <Icon name="bell" size={17} /><span>{t.incomingOrders}</span><b>{pendingSellerOrders.length}</b>
                </button>
                <button className={dashboardView === 'buyer-orders' ? 'dashboard-tab is-active' : 'dashboard-tab'} type="button" aria-current={dashboardView === 'buyer-orders' ? 'page' : undefined} onClick={() => navigateDashboardView('buyer-orders')}>
                  <Icon name="orders" size={17} /><span>{t.buyerOrders}</span><b>{dashboardData.buyerOrders.length}</b>
                </button>
              </nav>
            )}
            {dashboardView === 'overview' && (
              <section className="dashboard-overview-panel">
                <div className="dashboard-overview-copy">
                  <span className="eyebrow muted-eyebrow">{t.accountOverview}</span>
                  <h2>{authUser.user_metadata?.full_name || authUser.email}</h2>
                  <p>{t.dashboardIntro}</p>
                  <button className="dashboard-overview-link" type="button" onClick={() => { setSellerOrderFilter('requests'); navigateDashboardView('incoming-orders') }}>{t.viewOrderRequests}<Icon name="arrow" size={16} /></button>
                </div>
                <div className="dashboard-overview-stats">
                  <button type="button" onClick={() => navigateDashboardView('listings')}><span>{t.myListings}</span><strong>{dashboardData.listings.length}</strong></button>
                  <button type="button" onClick={() => navigateDashboardView('incoming-orders')}><span>{t.incomingOrders}</span><strong>{pendingSellerOrders.length}</strong></button>
                  <button type="button" onClick={() => navigateDashboardView('buyer-orders')}><span>{t.buyerOrders}</span><strong>{dashboardData.buyerOrders.length}</strong></button>
                </div>
              </section>
            )}
            {dashboardView === 'admin' && isAdmin && (
              <div className="admin-dashboard">
                <section className="admin-metric-grid" aria-label={t.adminDashboard}>
                  <article><span>{t.totalAccounts}</span><strong>{dashboardData.adminProfiles.length}</strong><Icon name="user" size={19} /></article>
                  <article><span>{t.totalListings}</span><strong>{dashboardData.adminProducts.length}</strong><Icon name="sparkle" size={19} /></article>
                  <article><span>{t.pendingReview}</span><strong>{pendingAdminProducts.length}</strong><Icon name="bell" size={19} /></article>
                  <article><span>{t.totalOrders}</span><strong>{dashboardData.adminOrders.length}</strong><Icon name="orders" size={19} /></article>
                </section>
                <section className="admin-panel">
                  <div className="dashboard-section-heading"><h2>{t.adminProducts}</h2><span>{pendingAdminProducts.length}</span></div>
                  {pendingAdminProducts.length === 0
                    ? <p className="dashboard-section-empty">{t.noPendingListings}</p>
                    : <div className="admin-listing-grid">
                      {pendingAdminProducts.map((product) => {
                        const seller = dashboardData.adminProfiles.find((profile) => profile.id === product.seller_id)
                        return (
                          <article className="admin-listing-card" key={product.id}>
                            {product.preview_url ? <img src={product.preview_url} alt="" /> : <div className="admin-listing-placeholder"><Icon name="sparkle" size={24} /></div>}
                            <div className="admin-listing-copy">
                              <span className="dashboard-status">{t.pendingReview}</span>
                              <h3>{product.name}</h3>
                              <p>{t[product.category] || product.category} · {product.item_type === 'digital' ? t.digital : t.physical}</p>
                              <p className="admin-listing-description">{product.description}</p>
                              <strong>{money(Number(product.price))}</strong>
                              <small>{seller?.full_name || t.notProvided} · {seller?.mobile_number || t.notProvided}</small>
                            </div>
                            <div className="admin-listing-actions">
                              <button className="button-primary" type="button" disabled={dashboardAction === product.id} onClick={() => setAdminListingStatus(product.id, 'approved')}>{dashboardAction === product.id ? '…' : t.approveListing}</button>
                              <button className="button-secondary" type="button" disabled={dashboardAction === product.id} onClick={() => setAdminListingStatus(product.id, 'rejected')}>{t.rejectListing}</button>
                            </div>
                          </article>
                        )
                      })}
                    </div>}
                </section>
                <section className="admin-panel">
                  <div className="dashboard-section-heading"><h2>{t.adminOrders}</h2><span>{dashboardData.adminOrders.length}</span></div>
                  {dashboardData.adminOrders.length === 0
                    ? <p className="dashboard-section-empty">{t.noAdminOrders}</p>
                    : <div className="admin-order-list">
                      {dashboardData.adminOrders.slice(0, 20).map((order) => {
                        const buyer = dashboardData.adminProfiles.find((profile) => profile.id === order.buyer_id)
                        const seller = dashboardData.adminProfiles.find((profile) => profile.id === order.seller_id)
                        const items = dashboardData.adminOrderItems.filter((item) => item.order_id === order.id)
                        const address = [order.shipping_address, order.shipping_city, order.shipping_district, order.shipping_postal_code].filter(Boolean).join(', ')
                        return (
                          <article className="admin-order-card" key={order.id}>
                            <div className="admin-order-heading"><div><span className="dashboard-status">{statusLabel(order.order_status)}</span><strong>{buyer?.full_name || order.shipping_name || t.notProvided}</strong></div><strong>{money(Number(order.total_amount))}</strong></div>
                            <div className="admin-order-meta"><span>{t.orderId}: {order.id}</span><span>{formatAdminDate(order.created_at)}</span></div>
                            <div className="admin-order-parties"><span>{t.buyerLabel}: {buyer?.full_name || order.shipping_name || t.notProvided} · {order.shipping_phone || t.notProvided}</span><span>{t.sellerRole}: {seller?.full_name || t.notProvided}</span></div>
                            {address && <p className="admin-order-address">{address}</p>}
                            <div className="admin-order-items">{items.map((item, index) => <span key={`${order.id}-${index}`}>{item.product_name} × {item.quantity}</span>)}</div>
                          </article>
                        )
                      })}
                    </div>}
                </section>
                <section className="admin-panel">
                  <div className="dashboard-section-heading"><h2>{t.adminAccounts}</h2><span>{dashboardData.adminProfiles.length}</span></div>
                  {dashboardData.adminProfiles.length === 0
                    ? <p className="dashboard-section-empty">{t.noAdminAccounts}</p>
                    : <div className="admin-account-list">{dashboardData.adminProfiles.map((profile) => {
                      return (
                        <article className="admin-account-row" key={profile.id}>
                          <div className="admin-account-avatar"><Icon name="user" size={16} /></div>
                          <div className="admin-account-info">
                            <strong>{profile.full_name || t.notProvided}</strong>
                            <span>{profile.email || t.notProvided} · {profile.mobile_number || t.notProvided}</span>
                            <span>{t.accountCreated}: {formatAdminDate(profile.auth_created_at)} · {t.lastActive}: {formatAdminDate(profile.last_sign_in_at)}</span>
                            <span>{t.accountListings}: {profile.listing_count} · {t.accountPurchases}: {profile.purchase_count} · {t.accountSales}: {profile.sale_count}</span>
                          </div>
                          <div className="admin-account-controls">
                            <span className={`dashboard-status${profile.is_banned ? ' is-banned' : ''}`}>
                              {profile.role === 'admin' ? t.adminRole : profile.role === 'seller' ? t.sellerRole : t.buyerRole}
                              {' · '}{profile.is_banned ? t.accountBannedStatus : t.accountActiveStatus}
                            </span>
                            {profile.role !== 'admin' && (
                              <button
                                className="button-secondary"
                                type="button"
                                disabled={dashboardAction === profile.id}
                                onClick={() => updateManagedAccount(profile, profile.role, !profile.is_banned)}
                              >
                                {dashboardAction === profile.id ? t.accountSaving : profile.is_banned ? t.unbanAccount : t.banAccount}
                              </button>
                            )}
                          </div>
                        </article>
                      )
                    })}</div>}
                </section>
              </div>
            )}
            {dashboardView === 'listings' && <section className="dashboard-section">
              <div className="dashboard-section-heading">
                <h2>{t.myListings}</h2>
                <button className="button-secondary dashboard-add-listing" type="button" onClick={() => { setListingSuccess(false); setListingError(''); navigate('listing') }}>{t.startListing}</button>
                <span>{dashboardData.listings.length}</span>
              </div>
              {dashboardError && dashboardData.listings.length === 0
                ? null
                : dashboardData.listings.length === 0
                ? <p className="dashboard-section-empty">{t.noListings}</p>
                : <div className="dashboard-listing-grid">
                  {dashboardData.listings.map((listing) => {
                    const categoryImage = products.find((product) => product.category === listing.category)?.image || products[0].image
                    return (
                      <article className="dashboard-listing-card" key={listing.id}>
                        <img src={listing.preview_url || categoryImage} alt={listing.name} />
                        <div className="dashboard-listing-copy">
                          <span className={`dashboard-status ${listing.status === 'approved' ? 'is-published' : ''}`}>{listing.status === 'approved' ? t.listingPublished : t.listingPending}</span>
                          <h3>{listing.name}</h3>
                          <p>{t[listing.category] || listing.category} · {listing.item_type === 'digital' ? t.digital : t.physical}</p>
                          <strong>{money(Number(listing.price))}</strong>
                          <button className="remove-link" type="button" disabled={dashboardAction === listing.id} onClick={() => removeSellerListing(listing.id)}>{dashboardAction === listing.id ? '…' : t.deleteListing}</button>
                        </div>
                      </article>
                    )
                  })}
                </div>}
            </section>}

            {dashboardView === 'incoming-orders' && <section className="dashboard-section" id="incoming-orders">
              <div className="dashboard-section-heading">
                <h2>{t.incomingOrders}</h2>
                <span>{sellerOrdersForView.length}</span>
              </div>
              <div className="seller-order-filters" role="group" aria-label={t.incomingOrders}>
                <button className={sellerOrderFilter === 'requests' ? 'is-active' : ''} type="button" onClick={() => setSellerOrderFilter('requests')}>{t.newRequests}<b>{pendingSellerOrders.length}</b></button>
                <button className={sellerOrderFilter === 'accepted' ? 'is-active' : ''} type="button" onClick={() => setSellerOrderFilter('accepted')}>{t.acceptedOrders}<b>{acceptedSellerOrders.length}</b></button>
                <button className={sellerOrderFilter === 'all' ? 'is-active' : ''} type="button" onClick={() => setSellerOrderFilter('all')}>{t.allOrders}<b>{dashboardData.sellerOrders.length}</b></button>
              </div>
              {sellerOrdersForView.length === 0
                ? <p className="dashboard-section-empty">{sellerOrderFilter === 'accepted' ? t.noAcceptedOrders : t.noSellerOrders}</p>
                : <div className="dashboard-order-list">
                  {sellerOrdersForView.map((order) => {
                    const items = dashboardData.sellerItems.filter((item) => item.order_id === order.id)
                    const accepted = acceptedSellerStatuses.includes(order.order_status)
                    const deliveryAddress = [order.shipping_address, order.shipping_city, order.shipping_district, order.shipping_postal_code].filter(Boolean).join(', ')
                    return (
                      <article className={`dashboard-order-card${accepted ? ' is-accepted' : ''}`} key={order.id}>
                        <div className="dashboard-order-heading">
                          <div><span className={`dashboard-status${accepted ? ' is-success' : ''}`}>{statusLabel(order.order_status)}</span><h3>{t.buyerLabel}: {order.shipping_name}</h3></div>
                          <strong>{money(Number(order.total_amount))}</strong>
                        </div>
                        <div className="dashboard-delivery"><strong>{t.orderId}</strong><span>{order.id}</span></div>
                        <div className="dashboard-order-items">
                          {items.map((item, index) => (
                            <div className="dashboard-order-item" key={`${order.id}-${index}`}>
                              {item.preview_url
                                ? <img src={item.preview_url} alt={item.product_name} loading="lazy" />
                                : <span className="dashboard-order-item-placeholder"><Icon name="bag" size={18} /></span>}
                              <span>{item.product_name} <small>× {item.quantity}</small></span>
                              <strong>{money(Number(item.unit_price) * item.quantity)}</strong>
                            </div>
                          ))}
                        </div>
                        {order.order_status === 'completed' && (
                          <div className="order-success-banner" role="status">
                            <span className="order-success-icon"><Icon name="check" size={19} /></span>
                            <div><strong>{t.buyerCompletedSuccessTitle}</strong><p>{t.buyerCompletedSuccessText}</p></div>
                          </div>
                        )}
                        {accepted && (
                          <div className="dashboard-delivery">
                            <strong>{t.deliveryDetails}</strong>
                            <div className="buyer-delivery-grid">
                              <div><span>{t.buyerLabel}</span><strong>{order.shipping_name || t.notProvided}</strong></div>
                              <div><span>{t.phone}</span>{order.shipping_phone ? <a href={`tel:${encodeURIComponent(order.shipping_phone)}`}>{order.shipping_phone}</a> : <strong>{t.notProvided}</strong>}</div>
                              <div className="buyer-delivery-address"><span>{t.address}</span><strong>{deliveryAddress || t.notProvided}</strong></div>
                              {order.shipping_location_accuracy !== null && order.shipping_location_accuracy !== undefined && <div><span>{t.locationAccuracy}</span><strong>±{Math.round(order.shipping_location_accuracy)} m</strong></div>}
                            </div>
                            <span className="dashboard-payment-note">{t.cashOnDelivery}</span>
                            <span>{t.sellerDelivery}</span>
                            <strong>{deliveryStageLabel(order.delivery_stage)}</strong>
                            {order.estimated_delivery_at && <span>{t.deliveryEtaLabel}: {formatDeliveryDate(order.estimated_delivery_at)}</span>}
                            {hasCoordinates(order.shipping_latitude, order.shipping_longitude) && (
                              <a href={`https://www.openstreetmap.org/?mlat=${order.shipping_latitude}&mlon=${order.shipping_longitude}#map=16/${order.shipping_latitude}/${order.shipping_longitude}`} target="_blank" rel="noreferrer">{t.openRoute}</a>
                            )}
                          </div>
                        )}
                        {order.delivery_stage === 'accepted' && (
                          <div className="dashboard-order-actions seller-delivery-fields">
                            <label className="form-field">
                              <span>{t.deliveryEtaLabel}</span>
                              <input
                                type="datetime-local"
                                required
                                min={toLocalDateTimeInput(new Date(Date.now() + 60_000).toISOString())}
                                value={deliveryEstimates[order.id] ?? toLocalDateTimeInput(order.estimated_delivery_at)}
                                onChange={(event) => setDeliveryEstimates((current) => ({ ...current, [order.id]: event.target.value }))}
                              />
                            </label>
                            <button
                              className="button-primary"
                              type="button"
                              disabled={dashboardAction === order.id}
                              onClick={() => beginSellerDelivery(order.id, deliveryEstimates[order.id] ?? toLocalDateTimeInput(order.estimated_delivery_at))}
                            >
                              {dashboardAction === order.id ? '…' : t.startDelivery}
                            </button>
                          </div>
                        )}
                        {order.delivery_stage === 'on_the_way' && (
                          <div className="dashboard-order-actions">
                            <button className="button-primary" type="button" disabled={dashboardAction === order.id} onClick={() => markSellerDeliveryAsHalfway(order.id)}>
                              {dashboardAction === order.id ? '…' : t.markHalfway}
                            </button>
                          </div>
                        )}
                        {order.delivery_stage === 'halfway' && (
                          <div className="dashboard-order-actions">
                            <button className="button-primary" type="button" disabled={dashboardAction === order.id} onClick={() => finishSellerDelivery(order.id)}>
                              {dashboardAction === order.id ? '…' : t.markArrived}
                            </button>
                          </div>
                        )}
                        {order.order_status === 'pending' && (
                          <div className="dashboard-order-actions">
                            <button className="button-primary" type="button" disabled={dashboardAction === order.id} onClick={() => respondToOrder(order.id, true)}>{dashboardAction === order.id ? '…' : t.acceptOrder}</button>
                            <button className="button-secondary" type="button" disabled={dashboardAction === order.id} onClick={() => respondToOrder(order.id, false)}>{t.rejectOrder}</button>
                          </div>
                        )}
                      </article>
                    )
                  })}
                </div>}
            </section>}

            {dashboardView === 'buyer-orders' && <section className="dashboard-section">
              <div className="dashboard-section-heading"><h2>{t.buyerOrders}</h2><span>{dashboardData.buyerOrders.length}</span></div>
              {dashboardData.buyerOrders.length === 0
                ? <p className="dashboard-section-empty">{t.noBuyerOrders}</p>
                : <div className="dashboard-order-list">
                  {dashboardData.buyerOrders.map((order) => {
                    const items = dashboardData.buyerItems.filter((item) => item.order_id === order.id)
                    const existingReview = dashboardData.buyerReviews.find((review) => review.order_id === order.id)
                    const selectedRating = ratingDrafts[order.id] ?? existingReview?.rating ?? 0
                    const existingPlatformReview = dashboardData.platformReviews.find((review) => review.order_id === order.id)
                    const selectedPlatformRating = platformRatingDrafts[order.id] ?? existingPlatformReview?.rating ?? 0
                    const tracking = dashboardData.tracking.find((row) => row.order_id === order.id)
                    const hasSellerLocation = hasCoordinates(tracking?.latitude, tracking?.longitude)
                    const trackingVisible = Boolean(trackingExpandedOrderIds[order.id])
                    const routeState = roadRoutes[order.id]
                    const routeChart = routeState?.route && hasSellerLocation
                      ? getRouteChart(routeState.route.geometry.coordinates, tracking.latitude, tracking.longitude)
                      : null
                    const daysUntilDelivery = getDaysUntilDelivery(order.estimated_delivery_at)
                    const remainingRouteDistance = routeChart
                      ? (routeState.route.distance * (1 - routeChart.progress)) / 1000
                      : null
                    const remainingTravelTime = routeChart
                      ? routeState.route.duration * (1 - routeChart.progress)
                      : null
                    const routeStatus = routeChart?.progress >= 0.9
                      ? t.routeAlmostThere
                      : routeChart?.progress >= 0.5
                        ? t.routeHalfway
                        : routeChart?.progress > 0.05
                          ? t.routeMoving
                          : t.routeStarted
                    const canTrackOrder = ['pending', 'confirmed', 'processing', 'shipped'].includes(order.order_status)
                    const canCancelOrder = ['pending', 'confirmed', 'processing'].includes(order.order_status)
                    const canDeleteOrder = ['pending', 'cancelled', 'cancelled_by_buyer', 'completed'].includes(order.order_status)
                    return (
                      <article className="dashboard-order-card" key={order.id}>
                        <div className="dashboard-order-heading">
                          <div><span className={`dashboard-status${acceptedSellerStatuses.includes(order.order_status) ? ' is-success' : ''}`}>{statusLabel(order.order_status)}</span><h3>{order.shipping_name}</h3></div>
                          <strong>{money(Number(order.total_amount))}</strong>
                        </div>
                        <div className="dashboard-delivery"><strong>{t.orderId}</strong><span>{order.id}</span></div>
                        <div className="dashboard-order-items">
                          {items.map((item, index) => (
                            <div className="dashboard-order-item" key={`${order.id}-${index}`}>
                              {item.preview_url
                                ? <img src={item.preview_url} alt={item.product_name} loading="lazy" />
                                : <span className="dashboard-order-item-placeholder"><Icon name="bag" size={18} /></span>}
                              <span>{item.product_name} <small>× {item.quantity}</small></span>
                              <strong>{money(Number(item.unit_price) * item.quantity)}</strong>
                            </div>
                          ))}
                        </div>
                        {['confirmed', 'processing', 'shipped', 'delivered'].includes(order.order_status) && (
                          <div className="order-success-banner" role="status">
                            <span className="order-success-icon"><Icon name="check" size={19} /></span>
                            <div><strong>{t.orderAcceptedSuccessTitle}</strong><p>{t.orderAcceptedSuccessText}</p></div>
                          </div>
                        )}
                        {order.order_status === 'completed' && (
                          <div className="order-success-banner" role="status">
                            <span className="order-success-icon"><Icon name="check" size={19} /></span>
                            <div><strong>{t.orderCompleteSuccess}</strong><p>{t.orderCompleteSuccessText}</p></div>
                          </div>
                        )}
                        {order.delivery_stage && order.delivery_stage !== 'not_started' && (
                          <div className="dashboard-delivery">
                            <strong>{t.deliveryProgressLabel}</strong>
                            <span>{deliveryStageLabel(order.delivery_stage)}</span>
                            {order.estimated_delivery_at && <span>{t.deliveryEtaLabel}: {formatDeliveryDate(order.estimated_delivery_at)}</span>}
                          </div>
                        )}
                        {order.order_status === 'completed' && (
                          <section className="order-review" aria-label={t.ratePurchase}>
                            <strong>{t.ratePurchase}</strong>
                            <div className="order-review-stars" role="group" aria-label={t.ratePurchase}>
                              {[1, 2, 3, 4, 5].map((rating) => (
                                <button
                                  className={rating <= selectedRating ? 'is-selected' : ''}
                                  type="button"
                                  key={rating}
                                  aria-label={`${rating} ${t.stars}`}
                                  aria-pressed={rating === selectedRating}
                                  disabled={Boolean(existingReview) || dashboardAction === order.id}
                                  onClick={() => setRatingDrafts((current) => ({ ...current, [order.id]: rating }))}
                                >
                                  <span aria-hidden="true">★</span>
                                </button>
                              ))}
                            </div>
                            {selectedRating > 0 && selectedRating !== existingReview?.rating && (
                              <button
                                className="button-secondary"
                                type="button"
                                disabled={dashboardAction === order.id}
                                onClick={() => submitOrderRating(order.id, selectedRating)}
                              >
                                {dashboardAction === order.id ? '…' : t.saveRating}
                              </button>
                            )}
                            {existingReview && <span className="order-review-saved">{t.ratingSaved}</span>}
                          </section>
                        )}
                        {order.order_status === 'completed' && (
                          <section className="order-review" aria-label={t.ratePlatform}>
                            <strong>{t.platformRatingTitle}</strong>
                            <div className="order-review-stars" role="group" aria-label={t.ratePlatform}>
                              {[1, 2, 3, 4, 5].map((rating) => (
                                <button
                                  className={rating <= selectedPlatformRating ? 'is-selected' : ''}
                                  type="button"
                                  key={rating}
                                  aria-label={`${rating} ${t.stars}`}
                                  aria-pressed={rating === selectedPlatformRating}
                                  disabled={Boolean(existingPlatformReview) || dashboardAction === order.id}
                                  onClick={() => setPlatformRatingDrafts((current) => ({ ...current, [order.id]: rating }))}
                                >
                                  <span aria-hidden="true">★</span>
                                </button>
                              ))}
                            </div>
                            {selectedPlatformRating > 0 && !existingPlatformReview && (
                              <button
                                className="button-secondary"
                                type="button"
                                disabled={dashboardAction === order.id}
                                onClick={() => submitPlatformOrderRating(order.id, selectedPlatformRating)}
                              >
                                {dashboardAction === order.id ? '…' : t.ratePlatform}
                              </button>
                            )}
                            {existingPlatformReview && <span className="order-review-saved">{t.platformRatingSaved}</span>}
                          </section>
                        )}
                        <div className="dashboard-delivery">
                          <strong>{t.cashOnDelivery}</strong>
                          {canTrackOrder && (
                            <>
                              <button
                                className="button-secondary tracking-toggle"
                                type="button"
                                aria-expanded={trackingVisible}
                                onClick={() => setTrackingExpandedOrderIds((current) => ({ ...current, [order.id]: !current[order.id] }))}
                              >
                                {trackingVisible ? t.hideTracking : t.trackOrder}
                              </button>
                              <span className="tracking-privacy-note">{t.routePrivacyNote}</span>
                            </>
                          )}
                          {trackingVisible && (
                            <>
                              <strong>{t.contactDetails}</strong>
                              <span>{order.shipping_name} · {order.shipping_phone}</span>
                              <span>{order.shipping_address}, {order.shipping_city}, {order.shipping_district} {order.shipping_postal_code}</span>
                              {order.shipping_location_accuracy !== null && order.shipping_location_accuracy !== undefined && <span>{t.locationAccuracy}: ±{Math.round(order.shipping_location_accuracy)} m</span>}
                              {order.estimated_delivery_at && (
                                <span>
                                  {t.deliveryBy}: {formatDeliveryDate(order.estimated_delivery_at)}
                                  {daysUntilDelivery !== null && ` · ${daysUntilDelivery === 0 ? t.arrivesToday : `${t.deliveryIn} ${daysUntilDelivery} ${daysUntilDelivery === 1 ? t.day : t.days}`}`}
                                </span>
                              )}
                              {order.delivery_stage === 'accepted' && !order.estimated_delivery_at && <span>{t.deliveryEstimatePending}</span>}
                              {order.order_status === 'pending' && <span>{t.requestPending}</span>}
                              {order.order_status === 'shipped' && hasSellerLocation && (
                                <>
                                  {routeState?.loading && <span>{t.deliveryRoute}…</span>}
                                  {routeState?.error && (
                                    <span role="alert">
                                      {t.routeUnavailable} <a href={getTrackingRouteUrl(tracking.latitude, tracking.longitude, order.shipping_latitude, order.shipping_longitude)} target="_blank" rel="noreferrer">{t.openRoute}</a>
                                    </span>
                                  )}
                                  {routeChart && (
                                    <div className="delivery-route-panel">
                                      <div className="delivery-route-heading">
                                        <strong>{routeStatus}</strong>
                                        <span>{t.routeProgress}: {Math.round(routeChart.progress * 100)}%</span>
                                      </div>
                                      <svg className="delivery-route-chart" viewBox="0 0 1000 300" role="img" aria-label={`${t.deliveryRoute}: ${routeStatus}`}>
                                        <path className="delivery-route-line" d={routeChart.path} />
                                        <path className="delivery-route-complete" d={routeChart.progressPath} />
                                        {routeChart.checkpoints.map((point, index) => <circle className="delivery-route-checkpoint" key={index} cx={point.x} cy={point.y} r="7" />)}
                                        <circle className="delivery-route-start" cx={routeChart.start.x} cy={routeChart.start.y} r="11" />
                                        <circle className="delivery-route-seller" cx={routeChart.routeMarker.x} cy={routeChart.routeMarker.y} r="13" />
                                        <circle className="delivery-route-end" cx={routeChart.destination.x} cy={routeChart.destination.y} r="11" />
                                      </svg>
                                      <div className="delivery-route-endpoints"><span>{t.routeStartPoint}</span><span>{t.routeEndPoint}</span></div>
                                      <div className="delivery-route-metrics">
                                        <span>{t.distanceRemaining}: {remainingRouteDistance.toFixed(1)} km</span>
                                        <span>{t.estimatedArrival}: {formatTravelDuration(remainingTravelTime, language)}</span>
                                        {tracking.updated_at && <span>{t.lastLocationUpdate}: {new Date(tracking.updated_at).toLocaleTimeString(language === 'hi' ? 'hi-IN' : 'en-IN')}</span>}
                                      </div>
                                      <a href={getTrackingRouteUrl(tracking.latitude, tracking.longitude, order.shipping_latitude, order.shipping_longitude)} target="_blank" rel="noreferrer">{t.openRoute}</a>
                                    </div>
                                  )}
                                </>
                              )}
                            </>
                          )}
                          {order.order_status === 'delivered' && (
                            <div className="dashboard-order-actions">
                              <button className="button-primary" type="button" disabled={dashboardAction === order.id} onClick={() => completeBuyerOrder(order.id)}>
                                {dashboardAction === order.id ? '…' : t.completeOrder}
                              </button>
                            </div>
                          )}
                          {canCancelOrder && (
                            <div className="dashboard-order-actions">
                              <button className="button-secondary" type="button" disabled={dashboardAction === order.id} onClick={() => cancelBuyerOrder(order.id)}>{dashboardAction === order.id ? '…' : t.cancelOrder}</button>
                            </div>
                          )}
                          {canDeleteOrder && (
                            <div className="dashboard-order-actions">
                              <button className="button-secondary" type="button" disabled={dashboardAction === order.id} onClick={() => deleteBuyerOrder(order.id)}>{dashboardAction === order.id ? '…' : t.deleteOrder}</button>
                            </div>
                          )}
                        </div>
                      </article>
                    )
                  })}
                </div>}
            </section>}
          </>
        )}
      </main>
    )
  }

  function ListingPage() {
    return (
      <main className="page-main inner-page listing-page">
        <button className="back-link" type="button" onClick={() => navigate('sell')}><Icon name="back" size={16} /> {t.navSell}</button>
        <div className="page-intro-row listing-intro"><div><span className="eyebrow muted-eyebrow">{t.navSell}</span><h1>{listingSuccess ? t.listingCompleteTitle : t.listingPageTitle}</h1><p>{listingSuccess ? t.listingPendingNotice : t.listingPageText}</p></div><span className="page-index">02 — 03</span></div>
        {listingSuccess ? (
          <div className="listing-success">
            <span className="empty-search-icon"><Icon name="shield" size={24} /></span>
            <h2>{t.listingSubmitted}</h2>
            <p>{t.listingPendingNotice}</p>
            <button type="button" className="button-primary" onClick={() => { setListingSuccess(false); setDraft({ name: '', category: 'artworks', itemType: 'physical', price: '', description: '' }); setPreviewFile(null); setDigitalFile(null); navigate('dashboard') }}>{t.dashboard} <Icon name="arrow" size={17} /></button>
          </div>
        ) : !authUser ? (
          <div className="listing-auth-required"><p>{t.accountRequired}</p><button className="button-primary" type="button" onClick={() => { setRedirectAfterAuth('listing'); openAuth('login') }}>{t.signIn} <Icon name="arrow" size={17} /></button></div>
        ) : profileLoading ? (
          <div className="catalog-loading">{t.dashboardLoading}</div>
        ) : (
          <form className="listing-page-form" onSubmit={submitListing}>
            {!supabaseConfigured && <div className="auth-setup-banner" role="status">{t.authSetup}</div>}
            <div className="listing-form-heading"><h2>{t.productDetails}</h2><p>{t.listingPendingNotice}</p></div>
            {listingError && <p className="auth-feedback auth-failure" role="alert">{listingError}</p>}
            <div className="form-grid">
              <label className="form-field"><span>{t.listingName}</span><input required minLength="2" maxLength="120" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>
              <label className="form-field"><span>{t.listingCategory}</span><select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })}>{categories.map((name) => <option key={name} value={name}>{t[name]}</option>)}</select></label>
              <label className="form-field"><span>{t.itemFormat}</span><select value={draft.itemType} onChange={(event) => { setDraft({ ...draft, itemType: event.target.value }); setDigitalFile(null) }}><option value="physical">{t.physical}</option><option value="digital">{t.digital}</option></select></label>
              <label className="form-field"><span>{t.listingPrice}</span><input required type="number" min="1" step="0.01" value={draft.price} onChange={(event) => setDraft({ ...draft, price: event.target.value })} /></label>
              <label className="form-field full-field"><span>{t.listingDescription}</span><textarea required minLength="10" maxLength="5000" rows="5" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
              <label className="form-field file-field"><span>{t.previewImage}</span><input required type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setPreviewFile(event.target.files?.[0] || null)} /></label>
              {draft.itemType === 'digital' && <label className="form-field file-field"><span>{t.digitalFile}</span><input required type="file" accept="application/pdf,.pdf" onChange={(event) => setDigitalFile(event.target.files?.[0] || null)} /></label>}
            </div>
            <button className="button-primary listing-submit" type="submit" disabled={listingBusy}>{listingBusy ? '…' : t.submitListing}<Icon name="arrow" size={17} /></button>
          </form>
        )}
      </main>
    )
  }

  function InfoPage({ contact = false, help = false, developer = false } = {}) {
    return (
      <main className="page-main inner-page info-page">
        <button className="back-link" type="button" onClick={() => navigate('home')}><Icon name="back" size={16} /> {t.home}</button>
        <span className="eyebrow muted-eyebrow">ARTREKHA</span>
        <h1>{help ? t.help : contact ? t.contact : developer ? t.developerPageTitle : t.about}</h1>
        <p>{help ? t.helpIntro : contact ? t.contactText : developer ? t.developerIntro : t.aboutText}</p>
        <section className="about-details" aria-label={contact ? t.contact : t.about}>
          <div className="about-detail"><span>{t.developerLabel}</span><strong>{t.developerName}</strong></div>
          <div className="about-detail"><span>{t.schoolLabel}</span><strong>{t.schoolName}</strong></div>
          <div className="about-detail"><span>{t.contactNumberLabel}</span><a href="tel:+91635057313">6350577313</a></div>
          <div className="about-detail"><span>{t.supportEmailLabel}</span><a href="mailto:innoavtechuru.himanshujangra@gmail.com">innoavtechuru.himanshujangra@gmail.com</a></div>
          <div className="about-detail"><span>{t.whatsappLabel}</span><a href="https://wa.me/91635057313" target="_blank" rel="noreferrer">{t.whatsappAction} <Icon name="arrow" size={14} /></a></div>
        </section>
        {help && <form className="help-form" onSubmit={prepareHelpEmail}>
          <h2>{t.help}</h2>
          <div className="form-grid">
            <label className="form-field"><span>{t.name}</span><input name="name" autoComplete="name" required /></label>
            <label className="form-field"><span>{t.email}</span><input name="email" type="email" autoComplete="email" required /></label>
            <label className="form-field full-field"><span>{t.messageLabel}</span><textarea name="message" rows="5" minLength="5" maxLength="3000" required /></label>
          </div>
          <button className="button-primary" type="submit">{t.sendEmail} <Icon name="arrow" size={17} /></button>
          {helpMailLink && <p className="help-email-result" role="status">{t.emailAppNotice} <a href={helpMailLink}>{t.sendEmail}</a></p>}
        </form>}
      </main>
    )
  }

  function ProfilePage() {
    const profileName = profileData?.full_name || authUser?.user_metadata?.full_name || t.notProvided
    const profilePhone = profileData?.mobile_number || authUser?.user_metadata?.mobile_number || t.notProvided
    const profileRole = profileData?.role === 'seller'
      ? t.sellerRole
      : profileData?.role === 'admin'
        ? t.adminRole
        : profileData?.role === 'buyer' ? t.buyerRole : ''
    const openProfileSection = (section) => {
      if (section === 'incoming-orders') setSellerOrderFilter('requests')
      navigate('dashboard')
      navigateDashboardView(section)
    }
    return (
      <main className="page-main inner-page profile-page">
        <div className="page-intro-row">
          <div>
            <span className="eyebrow muted-eyebrow">{t.welcome}</span>
            <h1>{t.profile}</h1>
            <p>{t.profileDetails}</p>
          </div>
          {authUser && <button className="button-secondary" type="button" onClick={handleSignOut}>{t.signOut}</button>}
        </div>
        {!authUser ? (
          <div className="profile-card profile-auth-required">
            <p>{t.accountRequired}</p>
            <button className="button-primary" type="button" onClick={() => openAuth('login')}>{t.signIn}</button>
          </div>
        ) : (
          <div className="profile-layout">
            <section className="profile-hero-card" aria-label={t.accountOverview}>
              <div className="profile-avatar"><Icon name="user" size={30} /></div>
              <div className="profile-hero-copy">
                {profileRole && <span className="profile-role-badge">{profileRole}</span>}
                <h2>{profileName}</h2>
                <p>{authUser.email || t.notProvided}</p>
              </div>
              <Icon name="sparkle" size={26} />
            </section>
            <section className="profile-details-card" aria-label={t.profileDetails}>
              <div className="profile-section-heading"><span className="eyebrow muted-eyebrow">{t.accountOverview}</span><h2>{t.profileDetails}</h2></div>
              <div className="profile-details-grid">
                <div><span>{t.name}</span><strong>{profileName}</strong></div>
                <div><span>{t.email}</span><strong>{authUser.email || t.notProvided}</strong></div>
                <div><span>{t.phone}</span><strong>{profilePhone}</strong></div>
              </div>
              {profileLoading && <p className="profile-loading" role="status">{t.dashboardLoading}</p>}
              {profileError && <p className="auth-feedback auth-failure" role="alert">{profileError}</p>}
            </section>
            <section className="profile-shortcuts" aria-label={t.dashboard}>
              {profileData?.role === 'admin'
                ? <button type="button" onClick={() => openProfileSection('admin')}><span className="profile-shortcut-icon"><Icon name="user" size={18} /></span><span>{t.adminDashboard}</span><Icon name="arrow" size={15} /></button>
                : <>
                  <button type="button" onClick={() => openProfileSection('listings')}><span className="profile-shortcut-icon"><Icon name="sparkle" size={18} /></span><span>{t.myListings}</span><Icon name="arrow" size={15} /></button>
                  <button type="button" onClick={() => openProfileSection('incoming-orders')}><span className="profile-shortcut-icon"><Icon name="bell" size={18} /></span><span>{t.incomingOrders}</span><Icon name="arrow" size={15} /></button>
                  <button type="button" onClick={() => openProfileSection('buyer-orders')}><span className="profile-shortcut-icon"><Icon name="orders" size={18} /></span><span>{t.buyerOrders}</span><Icon name="arrow" size={15} /></button>
                </>}
              <button type="button" onClick={() => { setListingSuccess(false); setListingError(''); navigate('listing') }}><span className="profile-shortcut-icon"><Icon name="bag" size={18} /></span><span>{t.addListing}</span><Icon name="arrow" size={15} /></button>
            </section>
          </div>
        )}
      </main>
    )
  }

  function BottomNavigation() {
    const ordersActive = page === 'dashboard' && dashboardView === 'buyer-orders'
    return (
      <nav className="mobile-bottom-nav" aria-label={t.mobileNavigation}>
        <button className={page === 'home' ? 'bottom-nav-item is-active' : 'bottom-nav-item'} type="button" onClick={() => navigate('home')}>
          <Icon name="home" size={20} /><span>{t.homeTab}</span>
        </button>
        <button className={`bottom-nav-item bottom-nav-orders${ordersActive ? ' is-active' : ''}`} type="button" onClick={() => { navigate('dashboard'); navigateDashboardView('buyer-orders') }}>
          <span className="bottom-nav-center-icon"><Icon name="orders" size={21} /></span><span>{t.myOrdersTab}</span>
        </button>
        <button className={page === 'profile' ? 'bottom-nav-item is-active' : 'bottom-nav-item'} type="button" onClick={() => navigate('profile')}>
          <Icon name="user" size={20} /><span>{t.profile}</span>
        </button>
      </nav>
    )
  }

  // Keep the page DOM stable while controlled fields update so typing never loses focus.
  let content
  if (isAccountBanned) {
    content = (
      <main className="page-main inner-page account-banned-page">
        <section>
          <span className="eyebrow muted-eyebrow">{t.accountBannedStatus}</span>
          <h1>{t.accountBannedMessage}</h1>
          <button className="button-secondary" type="button" onClick={handleSignOut}>{t.signOut}</button>
        </section>
      </main>
    )
  } else if (page === 'market') content = MarketPage()
  else if (page === 'product') content = ProductPage()
  else if (page === 'cart') content = CartPage()
  else if (page === 'checkout') content = CheckoutPage()
  else if (page === 'sell') content = SellPage()
  else if (page === 'listing') content = ListingPage()
  else if (page === 'auth') content = AuthPage()
  else if (page === 'dashboard') content = DashboardPage()
  else if (page === 'profile') content = ProfilePage()
  else if (page === 'about') content = InfoPage()
  else if (page === 'contact') content = InfoPage({ contact: true })
  else if (page === 'help') content = InfoPage({ help: true })
  else if (page === 'developer') content = InfoPage({ developer: true })
  else content = HomePage()

  const hasBottomNavigation = !isAccountBanned
  return <div className={`app-shell${hasBottomNavigation ? ' has-bottom-nav' : ''}`}><Header />{content}<Footer />{BottomNavigation()}{toast && <div className="toast-message" role="status"><span>✓</span>{toast}</div>}</div>
}

export default App
