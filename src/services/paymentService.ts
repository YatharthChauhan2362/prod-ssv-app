/**
 * Payment Service
 * Handles Razorpay payment integration
 */

const PAYMENT_API_URL = process.env.EXPO_PUBLIC_PAYMENT_API_URL || '';

export interface PaymentOrder {
	orderId: string;
	amount: number;
	currency: string;
	keyId: string;
	paymentId: string;
}

export interface PaymentVerification {
	razorpay_order_id: string;
	razorpay_payment_id: string;
	razorpay_signature: string;
}

/**
 * Create Razorpay order
 */
export async function createPaymentOrder(
	studentId: string,
	courseId: string,
	amount: number
): Promise<PaymentOrder> {
	try {
		const response = await fetch(PAYMENT_API_URL, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				action: 'createOrder',
				studentId: studentId,
				courseId: courseId,
				amount: amount,
				currency: 'INR',
			}),
		});

		const data = await response.json();

		if (data.success) {
			return {
				orderId: data.orderId,
				amount: data.amount,
				currency: data.currency,
				keyId: data.keyId,
				paymentId: data.paymentId,
			};
		} else {
			throw new Error(data.error || 'Failed to create payment order');
		}
	} catch (error: any) {
		console.error('Error creating payment order:', error);
		throw new Error('Failed to create payment order: ' + error.message);
	}
}

/**
 * Verify Razorpay payment
 */
export async function verifyPayment(
	studentId: string,
	courseId: string,
	verification: PaymentVerification
): Promise<boolean> {
	try {
		const response = await fetch(PAYMENT_API_URL, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				action: 'verifyPayment',
				studentId: studentId,
				courseId: courseId,
				razorpay_order_id: verification.razorpay_order_id,
				razorpay_payment_id: verification.razorpay_payment_id,
				razorpay_signature: verification.razorpay_signature,
			}),
		});

		const data = await response.json();
		return data.success === true;
	} catch (error: any) {
		console.error('Error verifying payment:', error);
		return false;
	}
}

/**
 * Get user payments
 */
export async function getUserPayments(studentId: string): Promise<any[]> {
	try {
		const response = await fetch(PAYMENT_API_URL, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				action: 'getUserPayments',
				studentId: studentId,
			}),
		});

		const data = await response.json();

		if (data.success) {
			return data.payments || [];
		}
		return [];
	} catch (error: any) {
		console.error('Error getting user payments:', error);
		return [];
	}
}

/**
 * Check if user has paid for a course
 */
export async function hasUserPaidForCourse(
	studentId: string,
	courseId: string
): Promise<boolean> {
	try {
		const payments = await getUserPayments(studentId);
		return payments.some(
			(payment) =>
				payment.courseId === courseId && payment.status === 'success'
		);
	} catch (error) {
		console.error('Error checking payment status:', error);
		return false;
	}
}
