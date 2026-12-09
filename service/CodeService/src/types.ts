export interface CaseInput {
	input: string;
	expected: string;
}

export type CaseErrorType = 'timeout' | 'output_limit' | 'runtime_error' | null;

export interface CaseResult extends CaseInput {
	actual: string | null;
	passed: boolean;
	error: string | null;
	errorType: CaseErrorType;
	stdout: string;
	stderr: string;
}

export type Verdict = 'Accepted' | 'Wrong Answer' | 'Runtime Error' | 'Time Limit Exceeded' | 'Output Limit Exceeded';

export interface PythonRunResult {
	stdout: string;
	stderr: string;
	result: string;
	exitCode: number | null;
	timedOut: boolean;
	outputExceeded: boolean;
}

export interface RunCasesOptions {
	// false on default, true on run
	runAll?: boolean;
	timeoutMs?: number;
}
