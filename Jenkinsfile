pipeline {
    agent any

    options {
        disableConcurrentBuilds()

        buildDiscarder(
            logRotator(numToKeepStr: '20')
        )

        timeout(
            time: 30,
            unit: 'MINUTES'
        )

        skipDefaultCheckout(true)
    }

    environment {
        PROJECT_NAME = "${env.JOB_BASE_NAME}"
        IMAGE_NAME = "${env.REGISTRY_URL}/${env.JOB_BASE_NAME}:${env.BUILD_NUMBER}"
        DOCKER_NETWORK = "openiov-management"
        DOCKERFILE_PATH = "Dockerfile"

        // 容器内存上限（由参数 APP_MEMORY_LIMIT 决定）
        // memory-swap 与 memory 取相同值 => 容器内禁用 swap
        APP_MEMORY_LIMIT = "${params.APP_MEMORY_LIMIT ?: '512m'}"
        APP_MEMORY_SWAP  = "${params.APP_MEMORY_LIMIT ?: '512m'}"
    }

    parameters {
        // 注：Jenkins 的 choice 参数不支持默认值字段，第一项即默认值
        choice(
            name: 'APP_MEMORY_LIMIT',
            choices: ['512m', '768m', '1024m', '256m', '1536m'],
            description: '''容器内存上限（docker run --memory），同时用作 memory-swap 以禁用 swap。
本项目为 nginx 静态站点容器，512m 已相当宽裕：
静态资源由宿主内核 page cache 承载，不占用容器 RSS，除非存在超大文件下载或异常内存增长。
若因内存不足被 OOMKilled，请上调该值。'''
        )
    }

    stages {
        stage('拉取代码') {
            steps {
                echo '================ 拉取代码 ================'

                checkout scm

                sh '''
                    set -eu

                    echo "任务名称：${JOB_NAME}"
                    echo "项目名称：${PROJECT_NAME}"
                    echo "构建编号：${BUILD_NUMBER}"
                    echo "Git分支：${GIT_BRANCH:-unknown}"
                    echo "Git提交：$(git rev-parse HEAD)"
                    echo "目标镜像：${IMAGE_NAME}"
                '''
            }
        }

        stage('环境检查') {
            steps {
                echo '================ 环境检查 ================'

                sh '''
                    set -eu

                    if [ -z "${REGISTRY_URL:-}" ]; then
                        echo "错误：Jenkins 未配置 REGISTRY_URL"
                        exit 1
                    fi

                    if [ ! -f "package.json" ]; then
                        echo "错误：项目根目录不存在 package.json"
                        exit 1
                    fi

                    if [ ! -f "package-lock.json" ]; then
                        echo "错误：项目根目录不存在 package-lock.json"
                        echo "请提交 package-lock.json，以便 Dockerfile 使用 npm ci"
                        exit 1
                    fi

                    if [ ! -f "${DOCKERFILE_PATH}" ]; then
                        echo "错误：项目根目录不存在 ${DOCKERFILE_PATH}"
                        exit 1
                    fi

                    if [ ! -f "ui-nginx.conf" ]; then
                        echo "错误：项目根目录不存在 ui-nginx.conf"
                        exit 1
                    fi

                    echo "容器内存上限：${APP_MEMORY_LIMIT}（memory-swap=${APP_MEMORY_SWAP}，swap 禁用）"

                    if ! printf '%s' "${APP_MEMORY_LIMIT}" | grep -Eq '^[0-9]+[mMgG]$'; then
                        echo "错误：非法的内存上限取值 ${APP_MEMORY_LIMIT}，应为 256m / 512m 这类格式"
                        exit 1
                    fi

                    echo "检查 Docker..."
                    docker version

                    echo "检查 Docker 网络：${DOCKER_NETWORK}"
                    docker network inspect "${DOCKER_NETWORK}" >/dev/null

                    echo "环境检查通过"
                '''
            }
        }

        stage('构建前端镜像') {
            steps {
                echo '================ 构建前端镜像 ================'

                sh '''
                    set -eu

                    GIT_COMMIT_ID="$(git rev-parse HEAD)"

                    docker build \
                        --network "${DOCKER_NETWORK}" \
                        --label "jenkins.job=${JOB_NAME}" \
                        --label "jenkins.build=${BUILD_NUMBER}" \
                        --label "git.commit=${GIT_COMMIT_ID}" \
                        --build-arg NODE_OPTIONS="--max-old-space-size=4096" \
                        --tag "${IMAGE_NAME}" \
                        --file "${DOCKERFILE_PATH}" \
                        .

                    echo "检查构建结果..."
                    docker image inspect "${IMAGE_NAME}" >/dev/null

                    echo "镜像构建成功：${IMAGE_NAME}"
                '''
            }
        }

        stage('上传镜像') {
            steps {
                echo '================ 上传镜像 ================'

                withCredentials([
                    usernamePassword(
                        credentialsId: 'tencent-tcr',
                        usernameVariable: 'REGISTRY_USERNAME',
                        passwordVariable: 'REGISTRY_PASSWORD'
                    )
                ]) {
                    sh '''
                        set -eu

                        REGISTRY_HOST="${REGISTRY_URL%%/*}"

                        export DOCKER_CONFIG="${WORKSPACE}/.docker-push-auth"

                        rm -rf "${DOCKER_CONFIG}"
                        mkdir -p "${DOCKER_CONFIG}"

                        cleanup_registry_auth() {
                            docker logout "${REGISTRY_HOST}" \
                                >/dev/null 2>&1 || true

                            rm -rf "${DOCKER_CONFIG}"
                        }

                        trap cleanup_registry_auth EXIT HUP INT TERM

                        echo "登录镜像仓库：${REGISTRY_HOST}"

                        echo "${REGISTRY_PASSWORD}" |
                            docker login "${REGISTRY_HOST}" \
                                --username "${REGISTRY_USERNAME}" \
                                --password-stdin

                        echo "上传镜像：${IMAGE_NAME}"

                        docker push "${IMAGE_NAME}"

                        echo "镜像上传成功：${IMAGE_NAME}"
                    '''
                }
            }
        }

        stage('部署镜像') {
            steps {
                echo '================ 部署镜像 ================'

                withCredentials([
                    usernamePassword(
                        credentialsId: 'tencent-tcr',
                        usernameVariable: 'REGISTRY_USERNAME',
                        passwordVariable: 'REGISTRY_PASSWORD'
                    )
                ]) {
                    sh '''
                        set -eu

                        REGISTRY_HOST="${REGISTRY_URL%%/*}"

                        echo "容器内存上限：${APP_MEMORY_LIMIT}（memory-swap=${APP_MEMORY_SWAP}，swap 禁用）"

                        to_mb() {
                            value=$1
                            number=${value%[mMgG]}
                            unit=${value#"${number}"}

                            case "${unit}" in
                                m|M) echo "${number}" ;;
                                g|G) echo $((number * 1024)) ;;
                                *) echo "0" ;;
                            esac
                        }

                        # 软限制（memory-reservation）取硬上限的 1/4，最小 64m
                        RESERVATION_ARG=""
                        LIMIT_MB=$(to_mb "${APP_MEMORY_LIMIT}")

                        if [ "${LIMIT_MB}" -gt 0 ]; then
                            RESERVATION_MB=$((LIMIT_MB / 4))

                            if [ "${RESERVATION_MB}" -lt 64 ]; then
                                RESERVATION_MB=64
                            fi

                            if [ "${RESERVATION_MB}" -ge "${LIMIT_MB}" ]; then
                                RESERVATION_MB=$((LIMIT_MB * 3 / 4))
                            fi

                            RESERVATION_ARG="--memory-reservation ${RESERVATION_MB}m"
                            echo "内存软限制：${RESERVATION_MB}m"
                        fi

                        export DOCKER_CONFIG="${WORKSPACE}/.docker-pull-auth"

                        rm -rf "${DOCKER_CONFIG}"
                        mkdir -p "${DOCKER_CONFIG}"

                        cleanup_registry_auth() {
                            docker logout "${REGISTRY_HOST}" \
                                >/dev/null 2>&1 || true

                            rm -rf "${DOCKER_CONFIG}"
                        }

                        trap cleanup_registry_auth EXIT HUP INT TERM

                        echo "登录镜像仓库：${REGISTRY_HOST}"

                        echo "${REGISTRY_PASSWORD}" |
                            docker login "${REGISTRY_HOST}" \
                                --username "${REGISTRY_USERNAME}" \
                                --password-stdin

                        OLD_IMAGE=""

                        if docker container inspect "${PROJECT_NAME}" \
                            >/dev/null 2>&1; then

                            OLD_IMAGE=$(
                                docker container inspect \
                                    --format '{{.Config.Image}}' \
                                    "${PROJECT_NAME}"
                            )

                            echo "当前运行镜像：${OLD_IMAGE}"
                        else
                            echo "当前不存在旧容器，本次为首次部署"
                        fi

                        echo "从 TCR 拉取目标镜像：${IMAGE_NAME}"

                        docker pull "${IMAGE_NAME}"

                        echo "停止并删除旧容器..."

                        docker stop "${PROJECT_NAME}" \
                            >/dev/null 2>&1 || true

                        docker rm "${PROJECT_NAME}" \
                            >/dev/null 2>&1 || true

                        echo "启动新容器..."

                        docker run -d \
                            --name "${PROJECT_NAME}" \
                            --network "${DOCKER_NETWORK}" \
                            --publish "10.66.0.1:8082:80" \
                            --restart unless-stopped \
                            --memory "${APP_MEMORY_LIMIT}" \
                            --memory-swap "${APP_MEMORY_SWAP}" \
                            ${RESERVATION_ARG} \
                            --label "jenkins.job=${JOB_NAME}" \
                            --label "jenkins.build=${BUILD_NUMBER}" \
                            --label "git.commit=$(git rev-parse HEAD)" \
                            "${IMAGE_NAME}"

                        echo "等待容器健康检查..."

                        COUNT=0
                        HEALTHY=false
                        FAIL_REASON=""

                        while [ "${COUNT}" -lt 12 ]; do
                            # 优先判断是否被 OOMKilled，便于直接给出内存不足的结论
                            OOM_KILLED=$(
                                docker container inspect \
                                    --format '{{.State.OOMKilled}}' \
                                    "${PROJECT_NAME}" \
                                    2>/dev/null || echo "false"
                            )

                            if [ "${OOM_KILLED}" = "true" ]; then
                                echo "容器因超出内存上限被 OOMKilled（当前上限 ${APP_MEMORY_LIMIT}）"
                                FAIL_REASON="oom"
                                break
                            fi

                            RUNNING=$(
                                docker container inspect \
                                    --format '{{.State.Running}}' \
                                    "${PROJECT_NAME}" \
                                    2>/dev/null || echo "false"
                            )

                            if [ "${RUNNING}" != "true" ]; then
                                echo "容器已经退出"
                                FAIL_REASON="exited"
                                break
                            fi

                            HEALTH_STATUS=$(
                                docker container inspect \
                                    --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' \
                                    "${PROJECT_NAME}"
                            )

                            echo "健康状态：${HEALTH_STATUS}"

                            if [ "${HEALTH_STATUS}" = "healthy" ]; then
                                HEALTHY=true
                                break
                            fi

                            if [ "${HEALTH_STATUS}" = "unhealthy" ]; then
                                echo "容器状态已经变为 unhealthy"
                                FAIL_REASON="unhealthy"
                                break
                            fi

                            COUNT=$((COUNT + 1))

                            echo "等待健康检查：${COUNT}/12"

                            sleep 5
                        done

                        if [ "${HEALTHY}" = "true" ]; then
                            echo "服务健康检查通过"

                            docker container inspect \
                                "${PROJECT_NAME}" \
                                --format '内存上限={{.HostConfig.Memory}} memory-swap={{.HostConfig.MemorySwap}} OOMKilled={{.State.OOMKilled}}'

                            docker stats \
                                --no-stream \
                                --format '容器={{.Name}} 内存={{.MemUsage}} 占上限={{.MemPerc}}' \
                                "${PROJECT_NAME}" || true

                            echo "部署成功：${IMAGE_NAME}"

                            exit 0
                        fi

                        echo "服务健康检查失败${FAIL_REASON:+（原因：${FAIL_REASON}）}"

                        if [ "${FAIL_REASON}" = "oom" ]; then
                            echo "建议：将参数 APP_MEMORY_LIMIT 上调后重新构建部署。"
                        fi

                        echo "================ 容器日志 ================"

                        docker logs \
                            --tail 200 \
                            "${PROJECT_NAME}" || true

                        echo "================ 内存/OOM 状态 ================"

                        docker container inspect \
                            "${PROJECT_NAME}" \
                            --format '内存上限={{.HostConfig.Memory}} memory-swap={{.HostConfig.MemorySwap}} OOMKilled={{.State.OOMKilled}} ExitCode={{.State.ExitCode}}' || true

                        docker stats \
                            --no-stream \
                            --format '容器={{.Name}} 内存={{.MemUsage}} 占上限={{.MemPerc}}' \
                            "${PROJECT_NAME}" || true

                        echo "================ 健康检查日志 ================"

                        docker container inspect \
                            --format '{{json .State.Health}}' \
                            "${PROJECT_NAME}" || true

                        echo "停止并删除异常容器..."

                        docker stop "${PROJECT_NAME}" \
                            >/dev/null 2>&1 || true

                        docker rm "${PROJECT_NAME}" \
                            >/dev/null 2>&1 || true

                        if [ -n "${OLD_IMAGE}" ]; then
                            echo "准备回滚到旧镜像：${OLD_IMAGE}"

                            if ! docker image inspect "${OLD_IMAGE}" \
                                >/dev/null 2>&1; then

                                echo "本地不存在旧镜像，尝试重新拉取：${OLD_IMAGE}"

                                docker pull "${OLD_IMAGE}"
                            fi

                            docker run -d \
                                --name "${PROJECT_NAME}" \
                                --network "${DOCKER_NETWORK}" \
                                --publish "10.66.0.1:8082:80" \
                                --restart unless-stopped \
                                --memory "${APP_MEMORY_LIMIT}" \
                                --memory-swap "${APP_MEMORY_SWAP}" \
                                ${RESERVATION_ARG} \
                                --label "jenkins.rollback=true" \
                                --label "jenkins.rollback.from=${IMAGE_NAME}" \
                                "${OLD_IMAGE}"

                            echo "已回滚到旧镜像：${OLD_IMAGE}"
                        else
                            echo "首次部署失败，没有旧镜像可以回滚"
                        fi

                        exit 1
                    '''
                }
            }
        }
    }

    post {
        success {
            echo "部署成功：${env.IMAGE_NAME}"
        }

        failure {
            echo '部署失败，请检查 Jenkins 构建日志和容器日志。'
        }

        always {
            echo '================ 清理认证目录 ================'

            sh '''
                rm -rf \
                    "${WORKSPACE}/.docker-push-auth" \
                    "${WORKSPACE}/.docker-pull-auth"
            '''

            echo '================ 清理 Workspace ================'

            deleteDir()
        }
    }
}
