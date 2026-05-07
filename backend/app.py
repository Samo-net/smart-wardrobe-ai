from flask import Flask
from flask_cors import CORS
from routes.wardrobe import wardrobe_bp
from routes.recommend import recommend_bp
from routes.chat import chat_bp
from routes.sustainability import sustainability_bp


def create_app():
    app = Flask(__name__)
    CORS(app)
    app.register_blueprint(wardrobe_bp, url_prefix="/wardrobe")
    app.register_blueprint(recommend_bp)
    app.register_blueprint(chat_bp)
    app.register_blueprint(sustainability_bp)
    return app


app = create_app()

if __name__ == "__main__":
    app.run(debug=True)
