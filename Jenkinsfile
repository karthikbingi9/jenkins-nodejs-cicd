pipeline {
    agent any
    options {
        skipDefaultCheckout(true)
        disableConcurrentBuilds()
        timeout(time: 15, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '10'))
        timestamps()
    }
    triggers { githubPush() }
    environment {
        CI = 'true'
        HEALTH_URL = 'http://54.196.227.126:3000/health'
    }
    stages {
        stage('Checkout') {
            steps { checkout scm; sh 'git rev-parse HEAD' }
        }
        stage('Install Dependencies') {
            steps { sh 'node --version && npm --version'; sh 'npm ci' }
        }
        stage('Run Tests') {
            steps { sh 'npm test' }
        }
        stage('Build') {
            steps {
                sh 'npm run build'
                archiveArtifacts artifacts: 'dist/**', fingerprint: true
            }
        }
        stage('Deploy Locally') {
            steps { sh 'bash scripts/deploy.sh' }
        }
        stage('Health Check') {
            steps { sh 'bash scripts/health-check.sh' }
        }
    }
    post {
        success { echo 'CI/CD successful: the new commit is healthy.' }
        failure { echo 'Pipeline failed. Inspect the failed stage and Console Output.' }
        always { echo 'Pipeline finished.' }
    }
}
