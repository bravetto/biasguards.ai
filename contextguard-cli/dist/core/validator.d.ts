/**
 * BiasGuard Core Validation Engine
 * JAHmere Webb Freedom Mission - August 25, 2025
 *
 * Recursive Intelligence System that validates:
 * - Framework contamination (React/Vue/Angular)
 * - Mission story authenticity
 * - Performance anti-patterns
 * - Code quality standards
 */
export interface ValidationResult {
    valid: boolean;
    score: number;
    issues: string[];
    recommendations?: string[];
    framework?: string;
    missionCompliant?: boolean;
}
export interface FrameworkConfig {
    name: string;
    goodPatterns: string[];
    badPatterns: string[];
    fileExtensions: string[];
}
export declare class BiasGuardValidator {
    private static readonly JAHMERE_WEBB_FACTS;
    private static readonly FRAMEWORKS;
    private static readonly PERFORMANCE_ANTI_PATTERNS;
    static validate(code: string, targetFramework?: string): ValidationResult;
    static validateFile(filePath: string, content: string, targetFramework?: string): ValidationResult;
    static getSupportedFrameworks(): string[];
    static getFrameworkConfig(framework: string): FrameworkConfig | undefined;
    /**
     * Detect if the input text is BiasGuard analysis output
     * This prevents infinite recursive analysis loops
     */
    private static isBiasGuardOutput;
    /**
     * Clean analysis method that strips BiasGuard output and analyzes original content
     */
    static cleanAnalyze(input: string, targetFramework?: string): ValidationResult;
}
//# sourceMappingURL=validator.d.ts.map