export function or<T>(value: T | null | undefined, fallback: T): T {
	return value ?? fallback;
}
