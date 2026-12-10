SCENARIOS_DATA = [
    {
        "module_slug": "professional-ethics-and-values",
        "title": "Pre-Release Security Vulnerability Discovery",
        "situation": (
            "Two days before your team's flagship student portal goes live for 4,000 users, you discover an SQL/authorization flaw "
            "that allows a logged-in user to view another student's private scholarship documents by modifying a request parameter. "
            "Your project manager worries that delaying launch will upset leadership and insists nobody will notice before next week's patch."
        ),
        "stakeholders": [
            "Students whose private financial and personal documents could be exposed",
            "Engineering team members responsible for security quality",
            "University leadership / project sponsors relying on platform trust",
            "IT security and compliance team"
        ],
        "values": [
            "Trust and User Safety",
            "Professional Accountability",
            "Data Privacy Protection",
            "Transparency and Honesty"
        ],
        "possible_actions": [
            {
                "id": "delay_and_patch",
                "label": "Document the severity clearly, block release of the affected endpoint, and fix + test authorization before launch.",
                "consequence_hint": "Protects user privacy and institutional trust, though it requires an honest schedule conversation with leadership."
            },
            {
                "id": "ship_and_monitor",
                "label": "Launch on schedule as requested while adding logging to watch if anyone exploits the parameter.",
                "consequence_hint": "Meets the initial deadline, but leaves 4,000 students' private records actively exposed to harm."
            },
            {
                "id": "disable_feature_temporarily",
                "label": "Launch core non-sensitive features on schedule while keeping the document viewer disabled behind a feature flag until patched and verified.",
                "consequence_hint": "Balances launch continuity with strict data protection when full delay is avoidable."
            }
        ],
        "educational_guidance": (
            "In software engineering, known authorization vulnerabilities involving private personal records carry severe, irreversible harm once exposed. "
            "Accountable engineers communicate concrete risks clearly—without blaming—and propose safe paths (either patching before launch or disabling the vulnerable module) rather than silently shipping known exposure."
        ),
    },
    {
        "module_slug": "professional-ethics-and-values",
        "title": "Non-Transparent User Data Collection",
        "situation": (
            "Your product team builds a free campus wellness and study timer app. To attract sponsors, a teammate proposes silently "
            "collecting fine-grained GPS location and installed app lists in the background, tucked inside a dense 12-page Terms of Service."
        ),
        "stakeholders": [
            "Student users expecting a simple, private study tool",
            "Engineering and product team",
            "External sponsors seeking behavioral insights",
            "Campus community trust"
        ],
        "values": [
            "Informed Consent",
            "Data Minimization",
            "Respect for User Autonomy",
            "Transparency"
        ],
        "possible_actions": [
            {
                "id": "minimization_opt_in",
                "label": "Reject silent tracking, apply data minimization, and limit telemetry strictly to essential aggregate usage with plain-language opt-in.",
                "consequence_hint": "Preserves genuine user trust and reduces breach liability, though sponsors receive less invasive data."
            },
            {
                "id": "bury_in_tos",
                "label": "Include a legal clause deep in the Terms of Service so collection is technically permitted.",
                "consequence_hint": "Creates legalistic cover without genuine informed consent, eroding trust if discovered."
            },
            {
                "id": "collect_anonymized_only",
                "label": "Propose strictly non-identifying, aggregate session metrics without GPS or personal device identifiers.",
                "consequence_hint": "Provides useful product insights while safeguarding individual student privacy."
            }
        ],
        "educational_guidance": (
            "Ethical data stewardship distinguishes legal fine print from genuine informed consent. "
            "Collecting sensitive behavioral or GPS data unnecessary for a study timer violates data minimization and treats users as data sources rather than respected people."
        ),
    },
    {
        "module_slug": "professional-ethics-and-values",
        "title": "Biased AI Screening Model Output",
        "situation": (
            "Your team develops an AI tool to shortlist internship applicants for a university career fair. During validation, you notice the model "
            "consistently assigns lower scores to applicants from community colleges and non-traditional backgrounds, even with identical project portfolios."
        ),
        "stakeholders": [
            "Internship applicants seeking fair evaluation",
            "Recruiters relying on automated rankings",
            "AI engineering team",
            "University career services"
        ],
        "values": [
            "Fairness and Justice",
            "Human Dignity and Respect",
            "Transparency in Automated Systems",
            "Accountability"
        ],
        "possible_actions": [
            {
                "id": "audit_and_human_review",
                "label": "Remove proxy features causing institutional bias, pause automated ranking, and require transparent human review of portfolios.",
                "consequence_hint": "Prevents systematic unfairness and keeps humans accountable for career-impacting decisions."
            },
            {
                "id": "deploy_with_warning",
                "label": "Deploy the ranking model unchanged with a tiny footnote telling recruiters to use discretion.",
                "consequence_hint": "Automation bias often causes busy reviewers to rely on scores anyway, leaving unfairness intact."
            },
            {
                "id": "retrain_and_benchmark",
                "label": "Audit dataset representation, retrain on skill-focused criteria, and publish subgroup fairness metrics before any pilot.",
                "consequence_hint": "Addresses root technical bias while maintaining transparency about system boundaries."
            }
        ],
        "educational_guidance": (
            "Machine learning models reflect patterns—and inequities—present in historical training data. "
            "When systems affect human opportunities, engineers hold responsibility to audit subgroup disparities, eliminate unfair proxies, and preserve meaningful human oversight."
        ),
    },
    {
        "module_slug": "professional-ethics-and-values",
        "title": "Intellectual Property & License Misuse",
        "situation": (
            "Facing a tight hackathon or client deadline, a teammate copies an entire core engine from a proprietary repository they had access to "
            "during a previous internship, stripping copyright headers so the team can submit on time."
        ),
        "stakeholders": [
            "Original software authors and previous employer",
            "Your current team and project credibility",
            "Hackathon judges / client receiving the deliverable",
            "Open-source and engineering community standards"
        ],
        "values": [
            "Integrity and Honesty",
            "Respect for Creators' Labor",
            "Professional Accountability",
            "Fairness"
        ],
        "possible_actions": [
            {
                "id": "remove_and_rebuild",
                "label": "Speak respectfully with the teammate, remove the proprietary code immediately, and build a smaller original scope or use properly licensed open-source libraries.",
                "consequence_hint": "Protects the team's integrity and avoids legal/academic violations, even if the demo is simpler."
            },
            {
                "id": "keep_for_demo_only",
                "label": "Keep the copied code just for the demo presentation and promise to rewrite it next week.",
                "consequence_hint": "Still constitutes IP infringement and misrepresents original authorship to judges or clients."
            },
            {
                "id": "credit_original_author",
                "label": "Leave the proprietary code in place and add a citation without permission.",
                "consequence_hint": "Attribution alone does not grant legal permission to reuse proprietary closed-source code."
            }
        ],
        "educational_guidance": (
            "Respecting intellectual property is both a legal obligation and an expression of honesty toward fellow creators. "
            "Delivering a modest, genuine solution built with properly licensed tools upholds professional trust far better than inflated work built on unpermitted code."
        ),
    },
    {
        "module_slug": "professional-ethics-and-values",
        "title": "Workplace Pressure to Hide a Technical Defect",
        "situation": (
            "During a summer engineering internship, you find a rounding defect in a billing/reporting microservice that slightly overcharges "
            "small business customers on recurring invoices. Your mentor says fixing it will trigger an awkward audit and advises 'leaving it quiet until Q4.'"
        ),
        "stakeholders": [
            "Small business customers being unfairly overcharged",
            "Engineering mentor and team",
            "Company leadership and finance compliance",
            "Your own professional integrity"
        ],
        "values": [
            "Transparency and Truthfulness",
            "Justice and Fairness to Users",
            "Ethical Courage",
            "Constructive Collaboration"
        ],
        "possible_actions": [
            {
                "id": "escalate_constructively",
                "label": "Document the defect reproducibly with impact estimates, share a ready fix PR, and escalate respectfully to engineering management if suppressed.",
                "consequence_hint": "Protects customers and helps the company correct billing errors before reputational and legal harm compounds."
            },
            {
                "id": "stay_silent_until_q4",
                "label": "Follow the mentor's advice quietly so you receive a strong return-offer evaluation.",
                "consequence_hint": "Avoids short-term friction, but knowingly allows ongoing financial harm to customers."
            },
            {
                "id": "patch_quietly_without_audit",
                "label": "Fix the rounding bug silently in an unrelated commit without mentioning past overcharges.",
                "consequence_hint": "Stops future errors, though affected customers never receive transparent correction for past billing."
            }
        ],
        "educational_guidance": (
            "Workplace pressure is one of the hardest tests of professional ethics, especially early in one's career. "
            "Combining factual documentation, a constructive technical fix, and calm escalation protects users while demonstrating mature engineering ownership."
        ),
    },
]
