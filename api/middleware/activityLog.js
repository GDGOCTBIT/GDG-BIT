const ActivityLog = require('../models/activityLogModel');
const User = require('../models/userModel');

// Log field names only. Never persist submitted values, credentials or tokens.
const allowedFields = new Set(['firstName', 'lastName', 'avatar', 'bio', 'links', 'isPrivate', 'showLinks', 'showCerts', 'hiddenByAdmin', 'teamGroup', 'teamRole', 'name', 'role', 'team', 'website', 'linkedin', 'github', 'twitter', 'instagram', 'title', 'description', 'tags', 'image', 'order']);

function audit(action, targetKind) {
    return async (req, res, next) => {
        let target = '';
        if (targetKind === 'member' && req.params.id) {
            try {
                const member = await User.findById(req.params.id).select('firstName lastName').lean();
                if (member) target = [member.firstName, member.lastName].filter(Boolean).join(' ');
            } catch (_) { /* invalid IDs are handled by the controller */ }
        } else if (targetKind === 'team') target = String(req.params.key || '').slice(0, 120);
        else if (targetKind === 'self') target = [req.user.firstName, req.user.lastName].filter(Boolean).join(' ');
        else target = String(req.params.id || req.params.email || req.body?.title || req.body?.name || '').slice(0, 120);
        const send = res.json;
        res.json = function (body) {
            if (res.statusCode < 400 && body?.success === true) {
                const fields = Object.keys(req.body || {}).filter((key) => allowedFields.has(key));
                const actor = [req.user.firstName, req.user.lastName].filter(Boolean).join(' ') || req.user.email || 'Member';
                ActivityLog.create({ actor, action, target, fields }).catch((err) => console.error('Activity log write failed:', err.message));
            }
            return send.call(this, body);
        };
        next();
    };
}
module.exports = audit;
