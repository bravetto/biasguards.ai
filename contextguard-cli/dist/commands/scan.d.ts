/**
 * ContextGuard Scan Command
 * Comprehensive project scanning with BiasGuard
 */
import { ValidationResult } from '../core/validator.js';
interface ScanOptions {
    path?: string;
    framework?: string;
    fix?: boolean;
    report?: boolean;
}
interface ScanResults {
    totalFiles: number;
    totalIssues: number;
    averageScore: number;
    frameworkContamination: number;
    missionCompliant: boolean;
    topIssues: string[];
    fileResults: Array<{
        file: string;
        result: ValidationResult;
    }>;
}
export declare function scanProject(options: ScanOptions): Promise<ScanResults>;
export {};
//# sourceMappingURL=scan.d.ts.map