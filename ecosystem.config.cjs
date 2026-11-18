// PM2 settings for the production server:  pm2 start ecosystem.config.cjs && pm2 save
// One process (the live room keeps its rooms in memory, so do not use cluster mode).
// Log rotation: pm2 install pm2-logrotate && pm2 set pm2-logrotate:max_size 20M && pm2 set pm2-logrotate:retain 14
module.exports = {
    apps: [
        {
            name: "samaale",
            script: "back-end/server.js",
            instances: 1,
            exec_mode: "fork",
            env: { NODE_ENV: "production" },
            max_memory_restart: "1500M",
            kill_timeout: 12000, // the server finishes open requests for up to 10 s on shutdown
            time: true,
            out_file: "logs/out.log",
            error_file: "logs/error.log",
            merge_logs: true
        }
    ]
};
