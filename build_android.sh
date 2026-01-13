#!/bin/bash
export EXPO_TOKEN="I6FjkacEOgn9fNh9R7AMKnBggSw_4BacFuNaxDn6"
cd "/Volumes/Yatri Cloud/org/wx/ssv_mac"

expect << 'EOF'
set timeout 600
spawn eas build --platform android --profile preview
expect {
    "Generate a new Android Keystore?" {
        send "y\r"
        exp_continue
    }
    "Would you like to upload your own keystore?" {
        send "n\r"
        exp_continue
    }
    "Build started" {
        expect eof
    }
    timeout {
        puts "Build process timed out or completed"
        exit 1
    }
    eof {
        puts "Build process completed"
    }
}
EOF
