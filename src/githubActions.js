
const express = require("express");
const { parseGitHubWorkflow } = require("./workflowParser");

const router = express.Router();

// Parse an uploaded GitHub Actions workflow without executing it.
router.post("/parse", (req, res) => {
    try {
        const { workflowText, defaultDuration } = req.body ?? {};

        const result = parseGitHubWorkflow(workflowText, {
            defaultDuration
        });

        res.json({
            success: true,
            ...result
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            error: error.message
        });
    }
});

module.exports = router;
